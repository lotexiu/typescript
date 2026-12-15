/** Numbers that describe a series of samples. */
type TSeriesSummary = {
	/** How many samples. */
	readonly count: number;
	/** Smallest. */
	readonly minimum: number;
	/** Largest. */
	readonly maximum: number;
	/** Arithmetic mean. */
	readonly mean: number;
	/** Middle value. */
	readonly median: number;
	/** 95th percentile. */
	readonly p95: number;
	/** 99th percentile. */
	readonly p99: number;
};

/** The smallest and largest sample of a stretch of a series: drawing both keeps spikes visible when there are more samples than pixels. */
type TSeriesBucket = {
	/** Smallest sample of the stretch. */
	readonly minimum: number;
	/** Largest sample of the stretch. */
	readonly maximum: number;
};

export type { TSeriesSummary, TSeriesBucket };
