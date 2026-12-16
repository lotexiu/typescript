/** The shape of a second order filter, with the names `BiquadFilterNode` uses. */
type TBiquadType = 'peaking' | 'lowshelf' | 'highshelf' | 'lowpass' | 'highpass' | 'notch' | 'bandpass' | 'allpass';

/** One band of an equalizer. */
type TBiquadFilter = {
	/** Shape of the filter. */
	readonly type: TBiquadType;
	/** Center or corner frequency, in hertz. */
	readonly frequency: number;
	/** Boost or cut in decibels; only `peaking` and the shelves use it. Default `0`. */
	readonly gain?: number;
	/** Linear Q: larger is narrower (or more resonant). Shelves ignore it. Default `Math.SQRT1_2`. */
	readonly quality?: number;
};

/** Transfer function of a filter, normalized so that `feedback[0]` is 1: the shape `IIRFilterNode` takes. */
type TBiquadCoefficients = {
	/** Numerator: b0, b1, b2. */
	readonly feedforward: readonly [number, number, number];
	/** Denominator: a0, a1, a2. */
	readonly feedback: readonly [number, number, number];
};

export type { TBiquadCoefficients, TBiquadFilter, TBiquadType };
