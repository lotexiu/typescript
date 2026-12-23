/** The half or quarter of the bounds a snapped window fills. */
type TSnapZone = 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

/** Where a window is drawn when it is not in its place: filling the bounds, or one zone of them. */
type TWindowPlacement = 'maximized' | TSnapZone;

/** What an arrow key does to a window: a placement, going back to its place, or minimizing. */
type TWindowPlacementStep = TWindowPlacement | 'restored' | 'minimized';

export type { TSnapZone, TWindowPlacement, TWindowPlacementStep };
