import type { TPoint } from '@ts/geometry/path/types';
import { TControlOptions } from '../control/types';
import { TRect, TSize } from '../position/types';
import { TMaybeReactive } from '../types';

/** Which axes the element may move along. */
type TDragAxis = 'both' | 'horizontal' | 'vertical';

/** What keeps a dragged element where it may be. */
type TDragLimits = {
	/** Area the element must stay inside; `undefined` leaves it free. */
	readonly bounds: TRect | undefined;
	/** Size of the dragged element, so its far edges also stay inside `bounds`. */
	readonly size: TSize;
	/** Axes allowed. */
	readonly axis: TDragAxis;
};

/** Options of a `Drag`. The value is the element's top-left corner. */
type TDragOptions = TControlOptions<TPoint> & {
	/** Area the element must stay inside (usually the viewport or a container). Static or reactive. */
	readonly bounds?: TMaybeReactive<TRect | undefined>;
	/** Size of the dragged element. Adapters measure it when a drag starts; set it here when it is known. */
	readonly size?: TSize;
	/** Default `both`. */
	readonly axis?: TDragAxis;
	/** Distance of one arrow key press. Default `10`. */
	readonly step?: number;
	/** Distance of Shift plus an arrow key. Default `step * 10`. */
	readonly largeStep?: number;
};

export type { TDragAxis, TDragLimits, TDragOptions };
