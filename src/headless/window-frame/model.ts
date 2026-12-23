import type { TPoint } from '@ts/geometry/path/types';
import { Computed, computed } from '@tsr-node/computed/model';
import { Signal, signal } from '@tsr-node/signal/model';
import { TReactive } from '@tsr-node/types';
import { Control } from '../control/model';
import { KEYS } from '../declarations';
import { TRect, TSize } from '../position/types';
import { TAttributes, TKeyIntent } from '../types';
import { HeadlessUtils } from '../utils';
import { TSnapZone, TWindowPlacement } from '../window-snap/types';
import { WindowSnapUtils } from '../window-snap/utils';
import { WINDOW_FRAME_DEFAULTS } from './declarations';
import { TWindowFrameOptions, TWindowGesture, TWindowState } from './types';
import { WindowFrameUtils } from './utils';

/**
 * The geometry of a window: where it is, moved and resized by a pointer (or the arrow keys), kept inside optional bounds,
 * and whether it is in its place, maximized or minimized. The value is the rectangle in its place; `frame` is the rectangle
 * to draw (the bounds while maximized, half or a quarter of them while snapped). Restoring goes back to the value, as in desktop
 * window managers.
 *
 * Pointer: `startGesture('move' | 'se' | ..., pointer)` on the title bar or an edge handle, then `pointerMove` and `pointerUp`.
 * Keyboard: arrows move by `step`, Ctrl plus arrows resize, Shift multiplies the distance.
 *
 * Snapping: `place('left')` fills a zone of the bounds and follows them when they change; `placeByKey` does it from arrow keys of a
 * shortcut of yours. With `snap: true`, dragging the window to an edge does it too: draw `dropRect` as the preview. Moving or resizing
 * a snapped window takes it out of the zone.
 *
 * Anatomy: `parts.root()` on the window, `parts.titlebar()` on the bar that moves it, `parts.title()` on its text and
 * `parts.handle(direction)` on each edge or corner that resizes it.
 * @example
 * const notes = new WindowFrame({ value: { x: 80, y: 60, width: 420, height: 300 }, bounds: viewport })
 * <header {...notes.parts.titlebar()} onPointerDown={(event) => notes.startGesture('move', { x: event.clientX, y: event.clientY })} />
 */
class WindowFrame extends Control<TRect> {
	/** Area the window must stay inside. */
	readonly bounds: TReactive<TRect | undefined>;
	/** Smallest size. */
	readonly minimum: TSize;
	/** Whether it can be resized. */
	readonly resizable: boolean;
	/** Distance of one arrow key press. */
	readonly step: number;
	/** `normal`, `maximized` or `minimized`. */
	readonly state: Signal<TWindowState>;
	/** What the pointer is doing to the window right now. */
	readonly gesture: Signal<TWindowGesture | undefined>;
	/** The zone of the bounds it is snapped to, if any. `maximize` keeps it, so restoring goes back to the zone; `place('maximized')` leaves it. */
	readonly zone: Signal<TSnapZone | undefined>;
	/** How it is drawn away from its place: `maximized`, a zone, or `undefined` when it is in its place. */
	readonly placement: Computed<TWindowPlacement | undefined>;
	/** What releasing the pointer now would do, while a window with `snap` is dragged. */
	readonly dropPlacement: Signal<TWindowPlacement | undefined>;
	/** The rectangle of `dropPlacement`, to draw as a preview. */
	readonly dropRect: Computed<TRect | undefined>;
	/** The rectangle to draw: the bounds while maximized, the zone while snapped, otherwise the value. */
	readonly frame: Computed<TRect>;
	/** Id of the title element (`aria-labelledby`). */
	readonly titleId: string;
	readonly #snap: boolean;
	readonly #dragToRestore: boolean;
	#startRect: TRect;
	#home: TRect;
	#lifted = false;
	#startPointer: TPoint = { x: 0, y: 0 };
	#stateBeforeMinimize: TWindowState = 'normal';

	/**
	 * Starts moving or resizing from a pointer position. Returns whether it started (not when minimized, resizing a
	 * fixed window, or maximized without `dragToRestore`).
	 */
	readonly startGesture = (gesture: TWindowGesture, pointer: TPoint): boolean => {
		if (!this.#accepts(gesture)) return false;
		return this.act(() => {
			this.#startRect = Signal.untracked(this.frame);
			this.#home = Signal.untracked(this.value);
			this.#lifted = false;
			this.#startPointer = pointer;
			this.gesture.set(gesture);
		});
	};

	/** Follows the pointer while a gesture is going; does nothing otherwise. */
	readonly pointerMove = (pointer: TPoint): boolean => {
		const gesture = Signal.untracked(this.gesture);
		if (gesture === undefined) return false;
		return this.act(() => {
			const distance = Math.hypot(pointer.x - this.#startPointer.x, pointer.y - this.#startPointer.y);
			this.#lifted ||= distance >= WINDOW_FRAME_DEFAULTS.LIFT_DISTANCE;
			if (Signal.untracked(this.placement) !== undefined) {
				if (!this.#lifted) return;
				this.#leavePlacement(gesture, pointer);
			}
			const delta = { x: pointer.x - this.#startPointer.x, y: pointer.y - this.#startPointer.y };
			const limits = this.#limits();
			this.set(gesture === 'move' ? WindowFrameUtils.move(this.#startRect, delta, limits) : WindowFrameUtils.resize(this.#startRect, gesture, delta, limits));
			if (gesture === 'move') this.dropPlacement.set(this.#placementUnder(pointer));
		});
	};

	/** Ends the gesture, snapping the window when it was dragged to an edge (`snap`). */
	readonly pointerUp = (): void => {
		const placement = Signal.untracked(this.dropPlacement);
		this.pointerCancel();
		if (placement !== undefined && this.place(placement)) this.set(this.#home);
	};

	/** Ends the gesture where the window is, without snapping (the pointer was cancelled or lost). */
	readonly pointerCancel = (): void => {
		this.gesture.set(undefined);
		this.dropPlacement.set(undefined);
	};

	/**
	 * Maximizes it or snaps it to a zone of the bounds; its value stays as the place to go back to. Returns whether it did
	 * (zones need bounds and a resizable window). A placement replaces the one before, so restoring after `place('maximized')` goes to its
	 * place even when it was snapped; use `maximize` to go back to the zone instead.
	 */
	readonly place = (placement: TWindowPlacement): boolean => {
		if (placement !== 'maximized' && (!this.resizable || Signal.untracked(this.bounds) === undefined)) return false;
		return this.act(() => {
			this.zone.set(placement === 'maximized' ? undefined : placement);
			this.state.set(placement === 'maximized' ? 'maximized' : 'normal');
		});
	};

	/**
	 * What an arrow key does in desktop window managers, for a shortcut such as Alt plus arrows: sides snap to halves, up and down go to
	 * quarters, up maximizes, the opposite arrow restores and down minimizes. Returns whether the window changed.
	 */
	readonly placeByKey = (key: string): boolean => {
		const step = WindowSnapUtils.step(Signal.untracked(this.placement), key);
		if (step === undefined || Signal.untracked(this.state) === 'minimized') return false;
		if (step === 'restored') return this.restore();
		if (step === 'minimized') return this.minimize();
		return this.place(step);
	};

	/** Fills the bounds, remembering the zone it was snapped to. */
	readonly maximize = (): boolean => this.act(() => this.state.set('maximized'));
	/** Hides it in the taskbar, remembering whether it was maximized. */
	readonly minimize = (): boolean =>
		this.act(() => {
			if (Signal.untracked(this.state) === 'minimized') return;
			this.#stateBeforeMinimize = Signal.untracked(this.state);
			this.state.set('minimized');
		});
	/** Goes back: from minimized to what it was, from maximized to its zone or its place, from a zone to its place. */
	readonly restore = (): boolean =>
		this.act(() => {
			const state = Signal.untracked(this.state);
			if (state === 'normal') this.zone.set(undefined);
			this.state.set(state === 'minimized' ? this.#stateBeforeMinimize : 'normal');
		});
	/** Maximizes, or restores when already maximized. */
	readonly toggleMaximize = (): boolean => (Signal.untracked(this.state) === 'maximized' ? this.restore() : this.maximize());

	/**
	 * Attributes for each part of the control, to spread on the elements you render (see the class description for the anatomy).
	 */
	readonly parts = {
		root: (): TAttributes => ({
			id: this.id,
			role: 'dialog',
			tabindex: -1,
			'aria-labelledby': this.titleId,
			'aria-hidden': HeadlessUtils.ariaFlag(this.state() === 'minimized'),
			'data-state': this.state(),
			'data-zone': this.zone(),
			'data-gesture': this.gesture(),
			'data-disabled': HeadlessUtils.presence(this.disabled()),
		}),
		titlebar: (): TAttributes => ({ 'data-window-titlebar': '', 'data-state': this.state() }),
		title: (): TAttributes => ({ id: this.titleId }),
		handle: (direction: string): TAttributes => ({
			'data-direction': direction,
			'aria-hidden': 'true',
			hidden: HeadlessUtils.presence(!this.resizable || this.state() !== 'normal'),
		}),
	};

	constructor(options: TWindowFrameOptions = {}) {
		const fallback = { x: 0, y: 0, width: 480, height: 320 };
		super('window', { ...options, value: WindowFrame.#initialRect(options, fallback) }, fallback);
		this.bounds = HeadlessUtils.reactive(options.bounds);
		this.minimum = options.minimum ?? { width: WINDOW_FRAME_DEFAULTS.MINIMUM_WIDTH, height: WINDOW_FRAME_DEFAULTS.MINIMUM_HEIGHT };
		this.resizable = options.resizable ?? true;
		this.step = options.step ?? WINDOW_FRAME_DEFAULTS.STEP;
		this.state = signal(options.state ?? 'normal');
		this.gesture = signal<TWindowGesture | undefined>(undefined);
		this.titleId = `${this.id}-title`;
		this.#snap = options.snap ?? false;
		this.#dragToRestore = options.dragToRestore ?? this.#snap;
		this.zone = signal<TSnapZone | undefined>(undefined);
		this.dropPlacement = signal<TWindowPlacement | undefined>(undefined);
		this.placement = computed(() => (this.state() === 'maximized' ? 'maximized' : this.zone()));
		this.dropRect = computed(() => this.#rectOf(this.dropPlacement()));
		this.#startRect = Signal.untracked(this.value);
		this.#home = this.#startRect;
		this.frame = computed(() => this.#rectOf(this.placement()) ?? this.value());
		this.onDispose(
			this.bounds.subscribe((bounds) => {
				if (bounds !== undefined && bounds.width > 0 && bounds.height > 0) this.set(Signal.untracked(this.value));
			})
		);
	}

	static #initialRect(options: TWindowFrameOptions, fallback: TRect) {
		const value = options.value ?? fallback;
		if (HeadlessUtils.isWritable<TRect>(value)) return value;
		if (![value.x, value.y, value.width, value.height].every(Number.isFinite)) return fallback;
		const area = Signal.untracked(HeadlessUtils.reactive(options.bounds));
		const bounds = area !== undefined && area.width > 0 && area.height > 0 ? area : undefined;
		const minimum = options.minimum ?? { width: WINDOW_FRAME_DEFAULTS.MINIMUM_WIDTH, height: WINDOW_FRAME_DEFAULTS.MINIMUM_HEIGHT };
		return WindowFrameUtils.fit(value, { bounds, minimum });
	}

	protected override normalize(next: TRect, current: TRect): TRect {
		const finite = [next.x, next.y, next.width, next.height].every(Number.isFinite);
		return finite ? WindowFrameUtils.fit(next, this.#limits()) : current;
	}

	protected override equals(left: TRect, right: TRect): boolean {
		return left.x === right.x && left.y === right.y && left.width === right.width && left.height === right.height;
	}

	protected override handleKey(event: TKeyIntent): boolean {
		if (Signal.untracked(this.state) !== 'normal') return false;
		const distance = this.step * (event.shiftKey ? WINDOW_FRAME_DEFAULTS.STEPS_PER_LARGE_STEP : 1);
		const { x, y, width, height } = Signal.untracked(this.frame);
		const arrow = { [KEYS.ARROW_LEFT]: [-1, 0], [KEYS.ARROW_RIGHT]: [1, 0], [KEYS.ARROW_UP]: [0, -1], [KEYS.ARROW_DOWN]: [0, 1] }[event.key];
		if (arrow === undefined) return false;
		const [horizontal, vertical] = [arrow[0] * distance, arrow[1] * distance];
		if (event.ctrlKey && !this.resizable) return false;
		return this.act(() => {
			this.zone.set(undefined);
			this.set(event.ctrlKey ? { x, y, width: width + horizontal, height: height + vertical } : { x: x + horizontal, y: y + vertical, width, height });
		});
	}

	#accepts(gesture: TWindowGesture): boolean {
		const state = Signal.untracked(this.state);
		if (gesture === 'move') return state === 'normal' || (state === 'maximized' && this.#dragToRestore);
		return state === 'normal' && this.resizable;
	}

	#leavePlacement(gesture: TWindowGesture, pointer: TPoint): void {
		if (gesture === 'move') {
			const drawn = this.#startRect;
			const share = (this.#startPointer.x - drawn.x) / drawn.width;
			this.set({ ...this.#home, x: pointer.x - share * this.#home.width, y: pointer.y - (this.#startPointer.y - drawn.y) });
			this.#startRect = Signal.untracked(this.value);
			this.#startPointer = pointer;
		} else this.set(this.#startRect);
		this.zone.set(undefined);
		this.state.set('normal');
	}

	#placementUnder(pointer: TPoint): TWindowPlacement | undefined {
		const bounds = Signal.untracked(this.bounds);
		if (!this.#snap || !this.#lifted || bounds === undefined) return undefined;
		const placement = WindowSnapUtils.placementAt(pointer, bounds);
		return placement === 'maximized' || this.resizable ? placement : undefined;
	}

	#rectOf(placement: TWindowPlacement | undefined): TRect | undefined {
		const bounds = this.bounds();
		if (placement === undefined || bounds === undefined) return undefined;
		return placement === 'maximized' ? bounds : WindowFrameUtils.fit(WindowSnapUtils.rect(placement, bounds), { bounds, minimum: this.minimum });
	}

	#limits() {
		return { bounds: Signal.untracked(this.bounds), minimum: this.minimum };
	}
}

export { WindowFrame };
