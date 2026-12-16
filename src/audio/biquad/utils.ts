import { BIQUAD_DECIBEL_QUALITY_TYPES, BIQUAD_DEFAULTS } from './declarations';
import type { TBiquadCoefficients, TBiquadFilter, TBiquadType } from './types';

type TTriple = [number, number, number];

/**
 * The math of equalizer bands, with the formulas of the Web Audio specification: the curve you draw is the sound a
 * `BiquadFilterNode` makes. Works without an audio context, so it also serves charts, tests and offline processing.
 * @example
 * const bands = [{ type: 'peaking', frequency: 1000, gain: 6, quality: 1.4 }]
 * BiquadUtils.response(bands, [100, 1000, 10000], 48000) // ≈ [0.1, 6, 0.1]
 */
class BiquadUtils {
	/** The normalized transfer function of one filter at a sample rate. */
	static coefficients(filter: TBiquadFilter, sampleRate: number): TBiquadCoefficients {
		const frequency = Math.min(Math.max(filter.frequency, 0), sampleRate / 2);
		const angle = (2 * Math.PI * frequency) / sampleRate;
		const cosine = Math.cos(angle);
		const amplitude = 10 ** ((filter.gain ?? BIQUAD_DEFAULTS.GAIN) / 40);
		const width = Math.sin(angle) / (2 * Math.max(filter.quality ?? BIQUAD_DEFAULTS.QUALITY, Number.EPSILON));
		switch (filter.type) {
			case 'peaking':
				return BiquadUtils.#normalize(
					[1 + width * amplitude, -2 * cosine, 1 - width * amplitude],
					[1 + width / amplitude, -2 * cosine, 1 - width / amplitude],
				);
			case 'lowshelf':
				return BiquadUtils.#shelf(amplitude, angle, 1);
			case 'highshelf':
				return BiquadUtils.#shelf(amplitude, angle, -1);
			case 'lowpass':
				return BiquadUtils.#pass([(1 - cosine) / 2, 1 - cosine, (1 - cosine) / 2], width, cosine);
			case 'highpass':
				return BiquadUtils.#pass([(1 + cosine) / 2, -(1 + cosine), (1 + cosine) / 2], width, cosine);
			case 'bandpass':
				return BiquadUtils.#pass([width, 0, -width], width, cosine);
			case 'notch':
				return BiquadUtils.#pass([1, -2 * cosine, 1], width, cosine);
			case 'allpass':
				return BiquadUtils.#pass([1 - width, -2 * cosine, 1 + width], width, cosine);
		}
	}

	/** How many decibels a filter adds or removes at `frequency`. */
	static gainAt({ feedforward, feedback }: TBiquadCoefficients, frequency: number, sampleRate: number): number {
		const angle = (2 * Math.PI * frequency) / sampleRate;
		const magnitude = BiquadUtils.#magnitude(feedforward, angle) / BiquadUtils.#magnitude(feedback, angle);
		return Math.max(BIQUAD_DEFAULTS.SILENCE_DECIBELS, 20 * Math.log10(magnitude));
	}

	/** Decibels of a chain of filters at each frequency. */
	static response(filters: readonly TBiquadFilter[], frequencies: readonly number[], sampleRate: number): number[] {
		const chain = filters.map((filter) => BiquadUtils.coefficients(filter, sampleRate));
		return frequencies.map((frequency) => chain.reduce((total, coefficients) => total + BiquadUtils.gainAt(coefficients, frequency, sampleRate), 0));
	}

	/** The value to assign to `BiquadFilterNode.Q.value`: that node takes decibels for `lowpass` and `highpass`. */
	static nodeQuality(type: TBiquadType, quality: number = BIQUAD_DEFAULTS.QUALITY): number {
		return BIQUAD_DECIBEL_QUALITY_TYPES.includes(type) ? 20 * Math.log10(quality) : quality;
	}

	static #pass(feedforward: TTriple, width: number, cosine: number): TBiquadCoefficients {
		return BiquadUtils.#normalize(feedforward, [1 + width, -2 * cosine, 1 - width]);
	}

	static #shelf(amplitude: number, angle: number, side: 1 | -1): TBiquadCoefficients {
		const cosine = Math.cos(angle) * side;
		const slope = 2 * Math.sqrt(amplitude) * (Math.sin(angle) / 2) * Math.SQRT2;
		const sum = amplitude + 1;
		const difference = amplitude - 1;
		return BiquadUtils.#normalize(
			[
				amplitude * (sum - difference * cosine + slope),
				2 * amplitude * (difference - sum * cosine) * side,
				amplitude * (sum - difference * cosine - slope),
			],
			[sum + difference * cosine + slope, -2 * (difference + sum * cosine) * side, sum + difference * cosine - slope],
		);
	}

	static #normalize(feedforward: TTriple, feedback: TTriple): TBiquadCoefficients {
		const leading = feedback[0];
		return {
			feedforward: [feedforward[0] / leading, feedforward[1] / leading, feedforward[2] / leading],
			feedback: [1, feedback[1] / leading, feedback[2] / leading],
		};
	}

	static #magnitude([first, second, third]: readonly [number, number, number], angle: number): number {
		return Math.hypot(
			first + second * Math.cos(angle) + third * Math.cos(2 * angle),
			second * Math.sin(angle) + third * Math.sin(2 * angle),
		);
	}
}

export { BiquadUtils };
