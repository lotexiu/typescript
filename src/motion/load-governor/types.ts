/** Options of `LoadGovernor`. */
type TLoadGovernorOptions = {
	/** Highest level, where it starts. `1` is an on/off relief; more levels give finer steps. */
	readonly maximum: number;
	/** Fraction of the best recent rate below which a sample counts as a drop. Default `0.7`. */
	readonly dropRatio?: number;
	/** Fraction of the best recent rate above which a sample counts as recovered. Default `0.92`. */
	readonly recoverRatio?: number;
	/** Drops in a row before going one level down. Default `2`. */
	readonly dropsToLower?: number;
	/** Recovered samples in a row before trying one level up; doubles each time going up made the rate drop again. Default `8`. */
	readonly samplesToRaise?: number;
	/** Rates whose best is below this are ignored: the machine is simply slow or the page was not drawing. Default `30`. */
	readonly minimumPeak?: number;
};

export type { TLoadGovernorOptions };
