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

/**
 * @internal
 */
const LOG_TICK_MULTIPLES: readonly number[] = [1, 2, 5];

export { LOG_TICK_MULTIPLES, TICK_ERROR_BREAKS, TICK_PRECISION_DIGITS, DEFAULT_TICK_COUNT };
