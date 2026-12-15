import type { TPoint } from '@ts/geometry/path/types';
import { Signal, signal } from '@tsr-node/signal/model';
import { Control } from '../control/model';
import { KEYS } from '../declarations';
import { TSize } from '../position/types';
import { TAttributes, TKeyIntent } from '../types';
import { HeadlessUtils } from '../utils';
import { INITIAL_VIEW, PAN_ZOOM_DEFAULTS } from './declarations';
import { TPanZoomOptions, TView } from './types';
import { PanZoomUtils } from './utils';

/**
 * Where a piece of content (an image, a chart, a diagram) sits inside a viewport: offset and magnification, changed by dragging,
 * the wheel or the keyboard. Zooming keeps the point under the cursor still. Points are in viewport coordinates (relative to the viewport element).
 *
 * Pointer: `startPan(point)`, `pan(point)`, `endPan()`. Zoom: `zoomAt(factor, point)`; the adapter turns the wheel into factors.
 * Keyboard: arrows pan, `+` and `-` zoom, `0` fits, `1` goes to the real size.
 *
 * Anatomy: `parts.root()` on the viewport, `parts.content()` on the moving content (apply `transform` from `value()`).
 * @example
 * const view = new PanZoom()
 * <div {...view.parts.root()} onKeyDown={view.keydown}><img style={{ transform: `translate(${view.value().x}px, ${view.value().y}px) scale(${view.value().scale})`, transformOrigin: '0 0' }} /></div>
 */
class PanZoom extends Control<TView> {
	/** Smallest scale. */
	readonly minimumScale: number;
	/** Largest scale. */
	readonly maximumScale: number;
	/** Factor of one zoom step. */
	readonly stepFactor: number;
	/** The content size, kept by `fit` so keys can refit it. */
	readonly contentSize: Signal<TSize | undefined>;
	/** The viewport size, kept by `fit`. */
	readonly viewportSize: Signal<TSize | undefined>;
	/** True between `startPan` and `endPan`. */
	readonly panning: Signal<boolean>;
	#startView: TView = INITIAL_VIEW;
	#startPoint: TPoint = { x: 0, y: 0 };

	/** Starts dragging the content from a viewport point. */
	readonly startPan = (point: TPoint): boolean =>
		this.act(() => {
			this.#startView = Signal.untracked(this.value);
			this.#startPoint = point;
			this.panning.set(true);
		});

	/** Follows the pointer while panning; does nothing otherwise. */
	readonly pan = (point: TPoint): boolean => {
		if (!Signal.untracked(this.panning)) return false;
		return this.act(() => this.set({ ...this.#startView, x: this.#startView.x + point.x - this.#startPoint.x, y: this.#startView.y + point.y - this.#startPoint.y }));
	};

	/** Ends the pan. */
	readonly endPan = (): void => {
		this.panning.set(false);
	};

	/** Moves the content by a distance. */
	readonly panBy = (deltaX: number, deltaY: number): boolean =>
		this.act(() => this.set({ ...Signal.untracked(this.value), x: Signal.untracked(this.value).x + deltaX, y: Signal.untracked(this.value).y + deltaY }));

	/** Multiplies the scale by `factor`, keeping the content point under `center` (a viewport point) still. */
	readonly zoomAt = (factor: number, center: TPoint): boolean =>
		this.act(() => this.set(PanZoomUtils.zoomAt(Signal.untracked(this.value), factor, center, this.minimumScale, this.maximumScale)));

	/** Records the sizes and shows all the content, centered. */
	readonly fit = (content: TSize, viewport: TSize): boolean => {
		this.contentSize.set(content);
		this.viewportSize.set(viewport);
		return this.act(() => this.set(PanZoomUtils.fit(content, viewport, this.minimumScale, this.maximumScale)));
	};

	/** Real size, centered on the viewport when its size is known. */
	readonly actualSize = (): boolean => {
		const [content, viewport] = [Signal.untracked(this.contentSize), Signal.untracked(this.viewportSize)];
		if (content === undefined || viewport === undefined) return this.act(() => this.set({ ...Signal.untracked(this.value), scale: 1 }));
		return this.act(() => this.set({ x: (viewport.width - content.width) / 2, y: (viewport.height - content.height) / 2, scale: 1 }));
	};

	/**
	 * Attributes for each part of the control, to spread on the elements you render (see the class description for the anatomy).
	 */
	readonly parts = {
		root: (): TAttributes => ({
			id: this.id,
			tabindex: this.disabled() ? -1 : 0,
			'aria-disabled': HeadlessUtils.ariaFlag(this.disabled()),
			'data-panning': HeadlessUtils.presence(this.panning()),
		}),
		content: (): TAttributes => ({ 'data-scale': Number(this.value().scale.toFixed(3)) }),
	};

	constructor(options: TPanZoomOptions = {}) {
		super('pan-zoom', options, INITIAL_VIEW);
		this.minimumScale = options.minimumScale ?? PAN_ZOOM_DEFAULTS.MINIMUM_SCALE;
		this.maximumScale = options.maximumScale ?? PAN_ZOOM_DEFAULTS.MAXIMUM_SCALE;
		this.stepFactor = options.stepFactor ?? PAN_ZOOM_DEFAULTS.BUTTON_FACTOR;
		this.contentSize = signal<TSize | undefined>(undefined);
		this.viewportSize = signal<TSize | undefined>(undefined);
		this.panning = signal(false);
	}

	protected override normalize(next: TView, current: TView): TView {
		if (![next.x, next.y, next.scale].every(Number.isFinite) || next.scale <= 0) return current;
		return { ...next, scale: Math.min(this.maximumScale, Math.max(this.minimumScale, next.scale)) };
	}

	protected override equals(left: TView, right: TView): boolean {
		return left.x === right.x && left.y === right.y && left.scale === right.scale;
	}

	protected override handleKey(event: TKeyIntent): boolean {
		const viewport = Signal.untracked(this.viewportSize);
		const center = viewport === undefined ? { x: 0, y: 0 } : { x: viewport.width / 2, y: viewport.height / 2 };
		const step = PAN_ZOOM_DEFAULTS.PAN_STEP;
		switch (event.key) {
			case KEYS.ARROW_LEFT:
				return this.panBy(step, 0);
			case KEYS.ARROW_RIGHT:
				return this.panBy(-step, 0);
			case KEYS.ARROW_UP:
				return this.panBy(0, step);
			case KEYS.ARROW_DOWN:
				return this.panBy(0, -step);
			case '+':
			case '=':
				return this.zoomAt(this.stepFactor, center);
			case '-':
				return this.zoomAt(1 / this.stepFactor, center);
			case '0':
				return this.#refit();
			case '1':
				return this.actualSize();
			default:
				return false;
		}
	}

	#refit(): boolean {
		const [content, viewport] = [Signal.untracked(this.contentSize), Signal.untracked(this.viewportSize)];
		return content === undefined || viewport === undefined ? false : this.fit(content, viewport);
	}
}

export { PanZoom };
