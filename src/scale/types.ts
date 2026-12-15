/** Two numbers: the start and the end of an interval. */
type TInterval = readonly [start: number, end: number];

/** Options of a `LinearScale`. */
type TLinearScaleOptions = {
	/** Keep results inside the range. Default `false`. */
	readonly clamp?: boolean;
};

export type { TInterval, TLinearScaleOptions };
