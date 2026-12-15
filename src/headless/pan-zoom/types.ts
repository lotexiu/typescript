import { TControlOptions } from '../control/types';

/** Where the content is: its top-left corner in the viewport and its magnification (`transform: translate(x, y) scale(scale)` with origin at the corner). */
type TView = {
	/** Horizontal offset of the content's corner. */
	readonly x: number;
	/** Vertical offset of the content's corner. */
	readonly y: number;
	/** Magnification, `1` is the real size. */
	readonly scale: number;
};

/** Options of a `PanZoom`. */
type TPanZoomOptions = TControlOptions<TView> & {
	/** Smallest scale. Default `0.05`. */
	readonly minimumScale?: number;
	/** Largest scale. Default `20`. */
	readonly maximumScale?: number;
	/** Factor of one zoom step (keys and buttons). Default `1.25`. */
	readonly stepFactor?: number;
};

export type { TView, TPanZoomOptions };
