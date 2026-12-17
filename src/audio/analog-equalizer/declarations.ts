import type { TAnalogBandControl, TAnalogBandType } from './types';

/** Every analog band type, in the order an equalizer usually lists them. */
const ANALOG_BAND_TYPES: readonly TAnalogBandType[] = [
	'off',
	'bell',
	'highpass',
	'highshelf',
	'lowpass',
	'lowshelf',
	'notch',
	'resonance',
	'allpass',
	'bandpass',
	'ladderpass',
	'ladderrejection',
];

/** The knobs each analog band type reads; the others are ignored. */
const ANALOG_BAND_CONTROLS: Readonly<Record<TAnalogBandType, readonly TAnalogBandControl[]>> = {
	off: [],
	bell: ['frequency', 'gain', 'quality'],
	highpass: ['frequency', 'quality'],
	highshelf: ['frequency', 'gain', 'quality'],
	lowpass: ['frequency', 'quality'],
	lowshelf: ['frequency', 'gain', 'quality'],
	notch: ['frequency', 'quality'],
	resonance: ['frequency', 'gain', 'quality'],
	allpass: ['frequency'],
	bandpass: ['frequency', 'quality', 'width'],
	ladderpass: ['frequency', 'gain', 'quality', 'width'],
	ladderrejection: ['frequency', 'gain', 'quality', 'width'],
};

/** The analog types that use `gain`. */
const ANALOG_GAIN_TYPES: readonly TAnalogBandType[] = ANALOG_BAND_TYPES.filter((type) =>
	ANALOG_BAND_CONTROLS[type].includes('gain')
);

/** The analog types that a chain of ordinary biquad filters can reproduce exactly. */
const ANALOG_BIQUAD_TYPES: readonly TAnalogBandType[] = [
	'off',
	'bell',
	'lowshelf',
	'highshelf',
	'lowpass',
	'highpass',
	'notch',
	'allpass',
];

/**
 * @internal
 */
const ANALOG_DEFAULTS = {
	HIGHEST_EDGE_FREQUENCY: 23500,
	LOWEST_BIQUAD_FREQUENCY: 10,
	HIGHEST_BIQUAD_FREQUENCY: 22000,
	MAXIMUM_BANDS: 32,
	NYQUIST_SHARE: 0.49,
	MINIMUM_RATIO: 1e-6,
	BIQUAD_QUALITY_LIMIT: 100,
} as const;

export {
	ANALOG_BAND_CONTROLS,
	ANALOG_BAND_TYPES,
	ANALOG_BIQUAD_TYPES,
	ANALOG_DEFAULTS,
	ANALOG_GAIN_TYPES,
};
