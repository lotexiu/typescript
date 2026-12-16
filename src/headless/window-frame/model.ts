import type { TPoint } from '@ts/geometry/path/types';
import { Computed, computed } from '@tsr-node/computed/model';
import { Signal, signal } from '@tsr-node/signal/model';
import { TReactive } from '@tsr-node/types';
import { Control } from '../control/model';
import { KEYS } from '../declarations';
import { TRect, TSize } from '../position/types';
import { TAttributes, TKeyIntent } from '../types';
import { HeadlessUtils } from '../utils';
import { WINDOW_FRAME_DEFAULTS } from './declarations';
import { TWindowFrameOptions, TWindowGesture, TWindowState } from './types';
import { WindowFrameUtils } from './utils';

/**
 * The geometry of a window: where it is, moved and resized by a pointer (or the arrow keys), kept inside optional bounds,
 * and whether it is in its place, maximized or minimized. The value is the rectangle in its place; `frame` is the rectangle
 * to draw (the bounds while maximized). Restoring goes back to the value, as in desktop window managers.
 *
 * Pointer: `startGesture('move' | 'se' | ..., pointer)` on the title bar or an edge handle, then `pointerMove` and `pointerUp`.
 * Keyboard: arrows move by `step`, Ctrl plus arrows resize, Shift multiplies the distance.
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
	/** The rectangle to draw: the bounds while maximized, otherwise the value. */
	readonly frame: Computed<TRect>;
	/** Id of the title element (`aria-labelledby`). */
	readonly titleId: string;
	#startRect: TRect;
	#startPointer: TPoint = { x: 0, y: 0 };
	#stateBeforeMinimize: TWindowState = 'normal';

	/** Starts moving or resizing from a pointer position. Returns whether it started (not when maximized, or resizing a fixed window). */
	readonly startGesture = (gesture: TWindowGesture, pointer: TPoint): boolean => {
		if (Signal.untracked(this.state) !== 'normal' || (gesture !== 'move' && !this.resizable)) return false;
		return this.act(() => {
			this.#startRect = Signal.untracked(this.value);
			this.#startPointer = pointer;
			this.gesture.set(gesture);
		});
	};

	/** Follows the pointer while a gesture is going; does nothing otherwise. */
	readonly pointerMove = (pointer: TPoint): boolean => {
		const gesture = Signal.untracked(this.gesture);
		if (gesture === undefined) return false;
		const delta = { x: pointer.x - this.#startPointer.x, y: pointer.y - this.#startPointer.y };
		const limits = this.#limits();
		return this.act(() =>
			this.set(gesture === 'move' ? WindowFrameUtils.move(this.#startRect, delta, limits) : WindowFrameUtils.resize(this.#startRect, gesture, delta, limits))
		);
	};

	/** Ends the gesture. */
	readonly pointerUp = (): void => {
		this.gesture.set(undefined);
	};

	/** Fills the bounds. */
	readonly maximize = (): boolean => this.act(() => this.state.set('maximized'));
	/** Hides it in the taskbar, remembering whether it was maximized. */
	readonly minimize = (): boolean =>
		this.act(() => {
			if (Signal.untracked(this.state) === 'minimized') return;
			this.#stateBeforeMinimize = Signal.untracked(this.state);
			this.state.set('minimized');
		});
	/** Goes back: from minimized to what it was, from maximized to its place. */
	readonly restore = (): boolean =>
		this.act(() => this.state.set(Signal.untracked(this.state) === 'minimized' ? this.#stateBeforeMinimize : 'normal'));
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
		this.#startRect = Signal.untracked(this.value);
		this.frame = computed(() => (this.state() === 'maximized' ? (this.bounds() ?? this.value()) : this.value()));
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
		const { x, y, width, height } = Signal.untracked(this.value);
		const arrow = { [KEYS.ARROW_LEFT]: [-1, 0], [KEYS.ARROW_RIGHT]: [1, 0], [KEYS.ARROW_UP]: [0, -1], [KEYS.ARROW_DOWN]: [0, 1] }[event.key];
		if (arrow === undefined) return false;
		const [horizontal, vertical] = [arrow[0] * distance, arrow[1] * distance];
		if (event.ctrlKey && !this.resizable) return false;
		return this.act(() => this.set(event.ctrlKey ? { x, y, width: width + horizontal, height: height + vertical } : { x: x + horizontal, y: y + vertical, width, height }));
	}

	#limits() {
		return { bounds: Signal.untracked(this.bounds), minimum: this.minimum };
	}
}

export { WindowFrame };
