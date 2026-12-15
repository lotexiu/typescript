/**
 * @internal
 */
const DEFAULT_SERIES_CAPACITY = 120;

/**
 * @internal
 */
const SUMMARY_PERCENTILES = { MEDIAN: 0.5, HIGH: 0.95, EXTREME: 0.99 } as const;

export { DEFAULT_SERIES_CAPACITY, SUMMARY_PERCENTILES };
