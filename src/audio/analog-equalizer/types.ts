/**
 * The shape of an analog (RLC) equalizer band. `bell`, the passes, the shelves, `notch` and `allpass` have a second
 * order biquad twin; `resonance`, `bandpass` and the two ladders are analog only (see `AnalogBandUtils.toBiquad`).
 */
type TAnalogBandType =
	| 'off'
	| 'bell'
	| 'highpass'
	| 'highshelf'
	| 'lowpass'
	| 'lowshelf'
	| 'notch'
	| 'resonance'
	| 'allpass'
	| 'bandpass'
	| 'ladderpass'
	| 'ladderrejection';

/** The knobs of a band; each type uses only some of them (see `ANALOG_BAND_CONTROLS`). */
type TAnalogBandControl = 'frequency' | 'gain' | 'quality' | 'width';

/** One band of an analog equalizer. */
type TAnalogBand = {
	/** Shape of the filter. */
	readonly type: TAnalogBandType;
	/** Center or corner frequency, in hertz. */
	readonly frequency: number;
	/** Boost or cut in decibels; only the types listed in `ANALOG_GAIN_TYPES` use it. */
	readonly gain: number;
	/** Analog Q: `0` is the widest and larger is narrower (or more resonant). */
	readonly quality: number;
	/** Width in octaves, used by `bandpass` and the ladders. */
	readonly width: number;
	/** How many identical stages are chained, `1` to `4`: a steeper slope. */
	readonly slope: number;
};

/** Result of `AnalogBandUtils.toBiquad`. */
type TAnalogBiquadConversion<TBand extends TAnalogBand> = {
	/** Bands that make the same curve, using only the types in `ANALOG_BIQUAD_TYPES` where possible. */
	readonly bands: readonly TBand[];
	/** How many original bands have no exact biquad equivalent and were kept or approximated. */
	readonly approximated: number;
};

export type { TAnalogBand, TAnalogBandControl, TAnalogBandType, TAnalogBiquadConversion };
