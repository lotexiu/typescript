import type { TBiquadType } from './types';

/** Every filter shape, in the order an equalizer usually lists them. */
const BIQUAD_TYPES: readonly TBiquadType[] = ['peaking', 'lowshelf', 'highshelf', 'lowpass', 'highpass', 'notch', 'bandpass', 'allpass'];

/** The shapes that use `gain`; the others ignore it. */
const BIQUAD_GAIN_TYPES: readonly TBiquadType[] = ['peaking', 'lowshelf', 'highshelf'];

/**
 * @internal
 */
const BIQUAD_DECIBEL_QUALITY_TYPES: readonly TBiquadType[] = ['lowpass', 'highpass'];

/**
 * @internal
 */
const BIQUAD_DEFAULTS = { QUALITY: Math.SQRT1_2, GAIN: 0, SILENCE_DECIBELS: -120 } as const;

export { BIQUAD_DECIBEL_QUALITY_TYPES, BIQUAD_DEFAULTS, BIQUAD_GAIN_TYPES, BIQUAD_TYPES };
