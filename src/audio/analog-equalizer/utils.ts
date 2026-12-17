import { ANALOG_DEFAULTS, ANALOG_GAIN_TYPES } from './declarations';
import type { TAnalogBand, TAnalogBandType, TAnalogBiquadConversion } from './types';

type TCoefficients = readonly [number, number, number];
type TSection = readonly [numerator: TCoefficients, denominator: TCoefficients];
type TPrototype = { readonly referenceFrequency: number; readonly sections: readonly TSection[] };

/**
 * The math of analog (RLC) equalizer bands, the model Easy Effects calls `RLC (BT)`: each band is a chain of analog
 * second order sections, drawn directly and turned into digital sections with the bilinear transform. It has types
 * that no single biquad makes (`ladderpass`, `ladderrejection`, `bandpass`, `resonance`), so `toBiquad` rewrites a
 * setting with ordinary biquad types where that is exact, and `biquadQuality` / `analogQuality` convert the Q between
 * the two models, which is what an `APO (DR)` preset needs. Works without an audio context.
 * @example
 * const band = { type: 'ladderpass', frequency: 1000, gain: 6, quality: 1, width: 4, slope: 1 } as const
 * AnalogBandUtils.response([band], [100, 1000, 10000]) // a flat plateau of +6 dB around 1 kHz
 * AnalogBandUtils.toBiquad([band]).bands // two high shelves that make the same curve
 */
class AnalogBandUtils {
	/** Decibels of a chain of bands at each frequency, from the analog prototypes. */
	static response(bands: readonly TAnalogBand[], frequencies: readonly number[]): number[] {
		const prototypes = bands.map((band) => AnalogBandUtils.#prototype(band));
		return frequencies.map((frequency) =>
			prototypes.reduce(
				(total, prototype) => total + AnalogBandUtils.#level(prototype, frequency),
				0
			)
		);
	}

	/**
	 * Digital second order sections of a chain of bands at a sample rate, each as `[b0, b1, b2, a1, a2]` already
	 * divided by `a0`: what an `AudioWorklet` or an `IIRFilterNode` chain needs. First order sections have `b2 = a2 = 0`.
	 */
	static digitalSections(bands: readonly TAnalogBand[], sampleRate: number): number[][] {
		const result: number[][] = [];
		for (const band of bands) {
			const { referenceFrequency, sections } = AnalogBandUtils.#prototype(band);
			const warp =
				1 /
				Math.tan(
					(Math.PI * Math.min(referenceFrequency, sampleRate * ANALOG_DEFAULTS.NYQUIST_SHARE)) /
						sampleRate
				);
			for (const [numerator, denominator] of sections) {
				const [feedforward, feedback] = AnalogBandUtils.#bilinear(numerator, denominator, warp);
				const leading = feedback[0];
				result.push([
					feedforward[0] / leading,
					feedforward[1] / leading,
					(feedforward[2] ?? 0) / leading,
					feedback[1] / leading,
					(feedback[2] ?? 0) / leading,
				]);
			}
		}
		return result;
	}

	/**
	 * Rewrites bands using the types that have a biquad twin (`ANALOG_BIQUAD_TYPES`) without changing the curve:
	 * `resonance` is a `bell` with another Q, `ladderpass` is a high shelf at the lower edge plus a high shelf of the
	 * opposite gain at the upper edge, and `ladderrejection` is a low shelf plus a high shelf. `bandpass` has no exact
	 * twin and is kept; so is any band whose edges fall outside 10 Hz to 22 kHz, and both count in `approximated`.
	 * Other properties of the bands (like `solo` and `mute`) are copied to every band that replaces them.
	 */
	static toBiquad<TBand extends TAnalogBand>(
		bands: readonly TBand[],
		maximumBands: number = ANALOG_DEFAULTS.MAXIMUM_BANDS
	): TAnalogBiquadConversion<TBand> {
		const converted: TBand[] = [];
		let approximated = 0;
		const replace = (band: TBand, type: TAnalogBandType, changes: Partial<TAnalogBand>): TBand => ({
			...band,
			type,
			...changes,
		});
		for (const band of bands) {
			const halfWidth = 2 ** (band.width / 2);
			const lowerEdge = band.frequency / halfWidth;
			const upperEdge = Math.min(
				band.frequency * halfWidth,
				ANALOG_DEFAULTS.HIGHEST_EDGE_FREQUENCY
			);
			const lowerFrequency = AnalogBandUtils.#clampFrequency(lowerEdge);
			const upperFrequency = AnalogBandUtils.#clampFrequency(upperEdge);
			const edgesFit = lowerFrequency === lowerEdge && upperFrequency === upperEdge;
			if (band.type === 'resonance') {
				const stageGain = 10 ** (band.gain / band.slope / 20);
				const quality = (band.slope / 2) * ((1 / stageGain + stageGain) * (1 + band.quality) - 1);
				converted.push(
					replace(band, 'bell', {
						quality: Math.min(Math.max(quality, 0), ANALOG_DEFAULTS.BIQUAD_QUALITY_LIMIT),
					})
				);
			} else if (band.type === 'ladderpass') {
				converted.push(
					replace(band, 'highshelf', { frequency: lowerFrequency }),
					replace(band, 'highshelf', { frequency: upperFrequency, gain: -band.gain })
				);
				if (!edgesFit) approximated++;
			} else if (band.type === 'ladderrejection') {
				converted.push(
					replace(band, 'lowshelf', { frequency: lowerFrequency }),
					replace(band, 'highshelf', { frequency: upperFrequency })
				);
				if (!edgesFit) approximated++;
			} else {
				converted.push(band);
				if (band.type === 'bandpass') approximated++;
			}
		}
		if (converted.length <= maximumBands) return { bands: converted, approximated };
		return {
			bands: converted.slice(0, maximumBands),
			approximated: approximated + converted.length - maximumBands,
		};
	}

	/**
	 * The Q a biquad of the same type needs to draw the same curve as this analog band: what an `APO (DR)` preset
	 * stores. Meaningful for `bell`, the shelves, the passes and `notch`; other types return the analog Q unchanged.
	 */
	static biquadQuality(band: TAnalogBand): number {
		if (band.type === 'bell') {
			const stageGain = 10 ** (band.gain / band.slope / 20);
			return (
				(Math.sqrt(stageGain) * (1 + (2 * band.quality) / band.slope)) /
				(2 * Math.sqrt(1 + stageGain * stageGain))
			);
		}
		return AnalogBandUtils.#sharesQualityConversion(band.type) ?
				(1 + band.quality) / 2
			:	band.quality;
	}

	/** The reverse of `biquadQuality`: the analog Q that draws the same curve as a biquad of `type` with `biquadQuality`. */
	static analogQuality(
		type: TAnalogBandType,
		biquadQuality: number,
		gain: number,
		slope: number
	): number {
		if (type === 'bell') {
			const stageGain = 10 ** (gain / slope / 20);
			return Math.max(
				0,
				(slope / 2) *
					((2 * biquadQuality * Math.sqrt(1 + stageGain * stageGain)) / Math.sqrt(stageGain) - 1)
			);
		}
		return AnalogBandUtils.#sharesQualityConversion(type) ?
				Math.max(0, 2 * biquadQuality - 1)
			:	biquadQuality;
	}

	/** Whether the band's analog Q differs from the Q of its biquad twin, so a conversion is needed. */
	static needsQualityConversion(type: TAnalogBandType): boolean {
		return AnalogBandUtils.#sharesQualityConversion(type) || type === 'bell';
	}

	static #sharesQualityConversion(type: TAnalogBandType): boolean {
		return (
			type === 'lowshelf' ||
			type === 'highshelf' ||
			type === 'lowpass' ||
			type === 'highpass' ||
			type === 'notch'
		);
	}

	static #clampFrequency(frequency: number): number {
		return Math.min(
			ANALOG_DEFAULTS.HIGHEST_BIQUAD_FREQUENCY,
			Math.max(ANALOG_DEFAULTS.LOWEST_BIQUAD_FREQUENCY, frequency)
		);
	}

	static #scale(coefficients: TCoefficients, factor: number): TCoefficients {
		return [coefficients[0] * factor, coefficients[1] * factor, coefficients[2] * factor];
	}

	static #prototype(band: TAnalogBand): TPrototype {
		const sections: TSection[] = [];
		const add = (numerator: TCoefficients, denominator: TCoefficients) =>
			sections.push([numerator, denominator]);
		const { type, quality, slope } = band;
		const linearGain = 10 ** ((ANALOG_GAIN_TYPES.includes(type) ? band.gain : 0) / 20);
		const damping = 2 / (1 + quality);
		let lowerEdge = band.frequency;
		let upperEdge = band.frequency;
		if (type === 'bandpass' || type === 'ladderpass' || type === 'ladderrejection') {
			const half = 2 ** (band.width / 2);
			lowerEdge = band.frequency / half;
			upperEdge = Math.min(band.frequency * half, ANALOG_DEFAULTS.HIGHEST_EDGE_FREQUENCY);
		}
		const edgeRatio = lowerEdge / upperEdge;
		if (type === 'lowpass' || type === 'highpass') {
			for (let index = 0; index < slope; index++)
				add(type === 'lowpass' ? [1, 0, 0] : [0, 0, 1], [1, damping, 1]);
		}
		if (type === 'bell' || type === 'resonance') {
			const stageGain = linearGain ** (1 / slope);
			const angle = Math.atan(stageGain);
			const bellDamping =
				type === 'bell' ? (2 * (1 / stageGain + stageGain)) / (1 + (2 * quality) / slope) : damping;
			for (let index = 0; index < slope; index++)
				add([1, bellDamping * Math.sin(angle), 1], [1, bellDamping * Math.cos(angle), 1]);
		}
		if (type === 'lowshelf' || type === 'highshelf') {
			const shelfGain = Math.sqrt(linearGain);
			const stageGain = shelfGain ** (1 / (2 * slope));
			for (let index = 0; index < slope; index++) {
				let numerator: TCoefficients = [stageGain, damping, 1 / stageGain];
				let denominator: TCoefficients = [1 / stageGain, damping, stageGain];
				if (type === 'highshelf') [numerator, denominator] = [denominator, numerator];
				if (index === 0) numerator = AnalogBandUtils.#scale(numerator, shelfGain);
				add(numerator, denominator);
			}
		}
		if (type === 'notch') add([1, 0, 1], [1, damping, 1]);
		if (type === 'allpass') add([1, -damping, 1], [1, damping, 1]);
		if (type === 'bandpass') {
			if (slope & 1) add([0, 1, 0], [1, 1 + edgeRatio, edgeRatio]);
			for (let index = slope & 1; index < slope; index += 2) {
				add([1, 0, 0], [1, damping, 1]);
				add([0, 0, 1], [1, damping * edgeRatio, edgeRatio * edgeRatio]);
			}
		}
		if (type === 'ladderpass' || type === 'ladderrejection') {
			const rejection = type === 'ladderrejection';
			const innerGain = Math.sqrt(rejection ? 1 / linearGain : linearGain);
			const outerGain = Math.sqrt(rejection ? linearGain : 1 / linearGain);
			const innerStage = innerGain ** (1 / (2 * slope));
			const outerStage = outerGain ** (1 / (2 * slope));
			for (let index = 0; index < slope; index++) {
				const stage = rejection ? outerStage : innerStage;
				const stageGain = rejection ? outerGain : innerGain;
				let numerator: TCoefficients = [stage, damping, 1 / stage];
				let denominator: TCoefficients = [1 / stage, damping, stage];
				if (!rejection) [numerator, denominator] = [denominator, numerator];
				if (index === 0) numerator = AnalogBandUtils.#scale(numerator, stageGain);
				add(numerator, denominator);
				let upperNumerator: TCoefficients = [
					1 / outerStage,
					damping * edgeRatio,
					edgeRatio * edgeRatio * outerStage,
				];
				const upperDenominator: TCoefficients = [
					outerStage,
					damping * edgeRatio,
					(edgeRatio * edgeRatio) / outerStage,
				];
				if (index === 0) upperNumerator = AnalogBandUtils.#scale(upperNumerator, outerGain);
				add(upperNumerator, upperDenominator);
			}
		}
		return { referenceFrequency: lowerEdge, sections };
	}

	static #level({ referenceFrequency, sections }: TPrototype, frequency: number): number {
		const ratio = frequency / referenceFrequency;
		const squared = ratio * ratio;
		let level = 0;
		for (const [numerator, denominator] of sections) {
			const upper = Math.hypot(numerator[0] - numerator[2] * squared, numerator[1] * ratio);
			const lower = Math.hypot(denominator[0] - denominator[2] * squared, denominator[1] * ratio);
			level += 20 * Math.log10(Math.max(upper / lower, ANALOG_DEFAULTS.MINIMUM_RATIO));
		}
		return level;
	}

	static #bilinear(
		numerator: TCoefficients,
		denominator: TCoefficients,
		warp: number
	): [readonly number[], readonly number[]] {
		const firstOrder = !numerator[2] && !denominator[2];
		const transform = (coefficients: TCoefficients): readonly number[] =>
			firstOrder ?
				[coefficients[0] + coefficients[1] * warp, coefficients[0] - coefficients[1] * warp]
			:	[
					coefficients[0] + coefficients[1] * warp + coefficients[2] * warp * warp,
					2 * coefficients[0] - 2 * coefficients[2] * warp * warp,
					coefficients[0] - coefficients[1] * warp + coefficients[2] * warp * warp,
				];
		return [transform(numerator), transform(denominator)];
	}
}

export { AnalogBandUtils };
