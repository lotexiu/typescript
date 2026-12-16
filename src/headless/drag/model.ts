import type { TPoint } from '@ts/geometry/path/types';
import { Signal, signal } from '@tsr-node/signal/model';
import { TReactive } from '@tsr-node/types';
import { Control } from '../control/model';
import { KEYS } from '../declarations';
import { TRect, TSize } from '../position/types';
import { TAttributes, TKeyIntent } from '../types';
import { HeadlessUtils } from '../utils';
import { DRAG_DEFAULTS, EMPTY_SIZE, ORIGIN_POINT } from './declarations';
import { TDragAxis, TDragOptions } from './types';
import { DragUtils } from './utils';

/**
 * The position of an element moved by a pointer (a window, a floating panel, a card), kept inside optional bounds.
 * The value is the element's top-left corner; the pointer enters as viewport coordinates, like `Slider` takes offsets.
 *
 * Pointer: `pointerDown` with the pointer position grabs the element where it was touched, `pointerMove` follows it,
 * `pointerUp` lets go. Keyboard: arrows move by `step` (Shift by `largeStep`).
 *
 * Anatomy: `parts.root()` on the element that moves (focusable, `data-dragging` while held).
 * @example
 * const windowFrame = new Drag({ bounds: { x: 0, y: 0, width: 1280, height: 720 }, size: { width: 300, height: 200 } })
 * <div {...windowFrame.parts.root()} onKeyDown={windowFrame.keydown} style={{ transform: `translate(${windowFrame.value().x}px, ${windowFrame.value().y}px)` }} />
 */
class Drag extends Control<TPoint> {
	/** Area the element must stay inside. */
	readonly bounds: TReactive<TRect | undefined>;
	/** Size of the dragged element; adapters update it when a drag starts. */
	readonly size: Signal<TSize>;
	/** Axes the element may move along. */
	readonly axis: TDragAxis;
	/** Distance of one arrow key press. */
	readonly step: number;
	/** Distance of Shift plus an arrow key. */
	readonly largeStep: number;
	/** True between `pointerDown` and `pointerUp`. */
	readonly dragging: Signal<boolean>;
	#grabOffset: TPoint = ORIGIN_POINT;

	/** Grabs the element at a pointer position. Returns whether the drag started. */
	readonly pointerDown = (pointer: TPoint): boolean =>
		this.act(() => {
			this.#grabOffset = DragUtils.grabOffset(pointer, Signal.untracked(this.value));
			this.dragging.set(true);
		});

	/** Follows the pointer while dragging; does nothing otherwise. */
	readonly pointerMove = (pointer: TPoint): boolean => {
		if (!Signal.untracked(this.dragging)) return false;
		return this.act(() => this.set(DragUtils.follow(pointer, this.#grabOffset)));
	};

	/** Lets go. */
	readonly pointerUp = (): void => {
		this.dragging.set(false);
	};

	/** Moves the element by a distance. */
	readonly moveBy = (deltaX: number, deltaY: number): boolean =>
		this.act(() => {
			const { x, y } = Signal.untracked(this.value);
			this.set({ x: x + deltaX, y: y + deltaY });
		});

	/**
	 * Attributes for each part of the control, to spread on the elements you render (see the class description for the anatomy).
	 */
	readonly parts = {
		root: (): TAttributes => ({
			id: this.id,
			tabindex: this.disabled() ? -1 : 0,
			'aria-disabled': HeadlessUtils.ariaFlag(this.disabled()),
			'data-axis': this.axis,
			'data-disabled': HeadlessUtils.presence(this.disabled()),
			'data-dragging': HeadlessUtils.presence(this.dragging()),
		}),
	};

	constructor(options: TDragOptions = {}) {
		super('drag', { ...options, value: Drag.#initialPoint(options) }, ORIGIN_POINT);
		this.bounds = HeadlessUtils.reactive(options.bounds);
		this.size = signal(options.size ?? EMPTY_SIZE);
		this.axis = options.axis ?? 'both';
		this.step = options.step ?? DRAG_DEFAULTS.STEP;
		this.largeStep = options.largeStep ?? this.step * DRAG_DEFAULTS.STEPS_PER_LARGE_STEP;
		this.dragging = signal(false);
		if (HeadlessUtils.isReactive(options.bounds)) {
			this.onDispose(
				this.bounds.subscribe((bounds) => {
					if (bounds !== undefined && bounds.width > 0 && bounds.height > 0) this.set(Signal.untracked(this.value));
				})
			);
		}
	}

	static #initialPoint(options: TDragOptions) {
		const value = options.value;
		if (value === undefined || HeadlessUtils.isWritable<TPoint>(value)) return value;
		if (!Number.isFinite(value.x) || !Number.isFinite(value.y)) return ORIGIN_POINT;
		const area = Signal.untracked(HeadlessUtils.reactive(options.bounds));
		const bounds = area !== undefined && area.width > 0 && area.height > 0 ? area : undefined;
		return DragUtils.constrain(value, value, { bounds, size: options.size ?? EMPTY_SIZE, axis: options.axis ?? 'both' });
	}

	protected override normalize(next: TPoint, current: TPoint): TPoint {
		if (!Number.isFinite(next.x) || !Number.isFinite(next.y)) return current;
		return DragUtils.constrain(next, current, {
			bounds: Signal.untracked(this.bounds),
			size: Signal.untracked(this.size),
			axis: this.axis,
		});
	}

	protected override equals(left: TPoint, right: TPoint): boolean {
		return left.x === right.x && left.y === right.y;
	}

	protected override handleKey(event: TKeyIntent): boolean {
		const distance = event.shiftKey ? this.largeStep : this.step;
		switch (event.key) {
			case KEYS.ARROW_LEFT:
				return this.moveBy(-distance, 0);
			case KEYS.ARROW_RIGHT:
				return this.moveBy(distance, 0);
			case KEYS.ARROW_UP:
				return this.moveBy(0, -distance);
			case KEYS.ARROW_DOWN:
				return this.moveBy(0, distance);
			default:
				return false;
		}
	}
}

export { Drag };
