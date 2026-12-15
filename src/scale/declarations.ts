/**
 * @internal
 */
const TICK_ERROR_BREAKS = {
	TEN: Math.sqrt(50),
	FIVE: Math.sqrt(10),
	TWO: Math.sqrt(2),
} as const;

/**
 * @internal
 */
const TICK_PRECISION_DIGITS = 12;

/**
 * @internal
 */
const DEFAULT_TICK_COUNT = 5;

export { TICK_ERROR_BREAKS, TICK_PRECISION_DIGITS, DEFAULT_TICK_COUNT };
