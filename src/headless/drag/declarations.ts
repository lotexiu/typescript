import type { TPoint } from '@ts/geometry/path/types';

/**
 * @internal
 */
const DRAG_DEFAULTS = {
	STEP: 10,
	STEPS_PER_LARGE_STEP: 10,
} as const;

/**
 * @internal
 */
const ORIGIN_POINT: TPoint = { x: 0, y: 0 };

/**
 * @internal
 */
const EMPTY_SIZE = { width: 0, height: 0 } as const;

export { DRAG_DEFAULTS, ORIGIN_POINT, EMPTY_SIZE };
