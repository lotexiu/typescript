import { TControlOptions } from '../control/types';
import { TRect, TSize } from '../position/types';
import { TMaybeReactive } from '../types';

/** Where a window is: in its place, filling its bounds, or hidden in the taskbar. */
type TWindowState = 'normal' | 'maximized' | 'minimized';

/** The edge or corner a resize drags (`n` top, `se` bottom right...). */
type TResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

/** What the pointer is doing to the window. */
type TWindowGesture = 'move' | TResizeDirection;

/** What keeps a window where it may be and how small it may get. */
type TWindowLimits = {
	/** Area the window must stay inside; `undefined` leaves it free. */
	readonly bounds: TRect | undefined;
	/** Smallest size the window may be resized to. */
	readonly minimum: TSize;
};

/** Options of a `WindowFrame`. The value is the window's rectangle while it is in its place. */
type TWindowFrameOptions = TControlOptions<TRect> & {
	/** Area the window must stay inside (usually the viewport minus the taskbar). Static or reactive. */
	readonly bounds?: TMaybeReactive<TRect | undefined>;
	/** Smallest size. Default `160` by `96`. */
	readonly minimum?: TSize;
	/** Starting state. Default `normal`. */
	readonly state?: TWindowState;
	/** Whether it can be resized. Default `true`. */
	readonly resizable?: boolean;
	/** Distance of one arrow key press. Default `16`. */
	readonly step?: number;
	/**
	 * Whether dragging the window to an edge of the bounds snaps it on release (see `dropPlacement`). Default `false`.
	 * `place` and `placeByKey` work either way.
	 */
	readonly snap?: boolean;
	/** Whether dragging the title bar of a maximized window brings it back to its size under the pointer. Default: the value of `snap`. */
	readonly dragToRestore?: boolean;
};

export type { TWindowState, TResizeDirection, TWindowGesture, TWindowLimits, TWindowFrameOptions };
