/**
 * @internal
 */
const WINDOW_FRAME_DEFAULTS = {
	MINIMUM_WIDTH: 160,
	MINIMUM_HEIGHT: 96,
	STEP: 16,
	STEPS_PER_LARGE_STEP: 4,
	LIFT_DISTANCE: 6,
} as const;

/**
 * @internal
 */
const WINDOW_RESIZE_DIRECTIONS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const;

export { WINDOW_FRAME_DEFAULTS, WINDOW_RESIZE_DIRECTIONS };
