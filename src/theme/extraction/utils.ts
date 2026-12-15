import {
	ACCENT_DEFAULTS,
	ACCENT_SHARE_EXPONENT,
	AXIS_WEIGHTS,
	BYTE_MAXIMUM,
	CHANNELS_PER_PIXEL,
	COMPONENTS_PER_SAMPLE,
	CONES_TO_LAB,
	CONES_TO_LINEAR,
	EXTRACTION_DEFAULTS,
	HEX_DIGITS_PER_CHANNEL,
	HEX_RADIX,
	LAB_TO_CONES,
	LINEAR_TO_CONES,
	SRGB_TRANSFER,
} from './declarations';
import type { TAccentOptions, TColorExtractionOptions, TExtractedColor } from './types';

type TGroup = { start: number; end: number };

/**
 * Finds the main colors of an image from its pixels, with no DOM: hand it the `data` of an `ImageData` (or any RGBA bytes).
 * Colors are grouped in OKLab, so groups follow what the eye separates, and each group's color is the average of its pixels.
 * @example
 * const colors = ColorExtractionUtils.extract(imageData.data, { count: 5 })
 * const accent = ColorExtractionUtils.pickAccent(colors)
 */
class ColorExtractionUtils {
	/** The `count` main colors of RGBA `pixels`, most common first. Empty when no pixel is opaque enough. */
	static extract(pixels: ArrayLike<number>, options: TColorExtractionOptions = {}): TExtractedColor[] {
		const count = Math.max(1, Math.floor(options.count ?? EXTRACTION_DEFAULTS.COUNT));
		const alphaMinimum = options.alphaMinimum ?? EXTRACTION_DEFAULTS.ALPHA_MINIMUM;
		const maximumSamples = options.maximumSamples ?? EXTRACTION_DEFAULTS.MAXIMUM_SAMPLES;
		const samples = ColorExtractionUtils.#sample(pixels, alphaMinimum, maximumSamples);
		const sampleCount = samples.length / COMPONENTS_PER_SAMPLE;
		if (sampleCount === 0) return [];
		const order = new Uint32Array(sampleCount);
		for (let index = 0; index < sampleCount; index += 1) order[index] = index;
		const groups = ColorExtractionUtils.#split(samples, order, count);
		return groups
			.map((group) => ColorExtractionUtils.#describe(samples, order, group, sampleCount))
			.sort((left, right) => right.share - left.share);
	}

	/**
	 * The color best suited as an accent: colorful, neither too dark nor too light, and present enough in the image. Falls back to the
	 * most colorful one, then to the most common. `undefined` for an empty list.
	 */
	static pickAccent(colors: readonly TExtractedColor[], options: TAccentOptions = {}): TExtractedColor | undefined {
		if (colors.length === 0) return undefined;
		const minimumLightness = options.minimumLightness ?? ACCENT_DEFAULTS.MINIMUM_LIGHTNESS;
		const maximumLightness = options.maximumLightness ?? ACCENT_DEFAULTS.MAXIMUM_LIGHTNESS;
		const minimumChroma = options.minimumChroma ?? ACCENT_DEFAULTS.MINIMUM_CHROMA;
		const score = (color: TExtractedColor) => color.chroma * Math.pow(color.share, ACCENT_SHARE_EXPONENT);
		const suitable = colors.filter((color) => color.lightness >= minimumLightness && color.lightness <= maximumLightness && color.chroma >= minimumChroma);
		const pool = suitable.length > 0 ? suitable : colors;
		return pool.reduce((best, color) => (score(color) > score(best) ? color : best));
	}

	/** Average lightness of the colors weighted by their share, `0` black to `1` white. `NaN` for an empty list. */
	static averageLightness(colors: readonly TExtractedColor[]): number {
		let total = 0;
		let weight = 0;
		for (const color of colors) {
			total += color.lightness * color.share;
			weight += color.share;
		}
		return weight === 0 ? Number.NaN : total / weight;
	}

	static #sample(pixels: ArrayLike<number>, alphaMinimum: number, maximumSamples: number): Float32Array {
		const pixelCount = Math.floor(pixels.length / CHANNELS_PER_PIXEL);
		const step = Math.max(1, Math.ceil(pixelCount / maximumSamples));
		const samples = new Float32Array(Math.ceil(pixelCount / step) * COMPONENTS_PER_SAMPLE);
		let written = 0;
		for (let pixel = 0; pixel < pixelCount; pixel += step) {
			const offset = pixel * CHANNELS_PER_PIXEL;
			if (pixels[offset + 3] < alphaMinimum) continue;
			const [lightness, greenRed, blueYellow] = ColorExtractionUtils.#toLab(pixels[offset], pixels[offset + 1], pixels[offset + 2]);
			samples[written] = lightness;
			samples[written + 1] = greenRed;
			samples[written + 2] = blueYellow;
			written += COMPONENTS_PER_SAMPLE;
		}
		return samples.slice(0, written);
	}

	static #split(samples: Float32Array, order: Uint32Array, count: number): TGroup[] {
		const groups: TGroup[] = [{ start: 0, end: order.length }];
		while (groups.length < count) {
			let widest = -1;
			let widestReach = 0;
			let widestAxis = 0;
			for (let index = 0; index < groups.length; index += 1) {
				const group = groups[index];
				if (group.end - group.start < 2) continue;
				const { axis, reach } = ColorExtractionUtils.#widestAxis(samples, order, group);
				if (reach > widestReach) {
					widest = index;
					widestReach = reach;
					widestAxis = axis;
				}
			}
			if (widest === -1) break;
			const group = groups[widest];
			order.subarray(group.start, group.end).sort((left, right) => samples[left * COMPONENTS_PER_SAMPLE + widestAxis] - samples[right * COMPONENTS_PER_SAMPLE + widestAxis]);
			const middle = ColorExtractionUtils.#bestCut(samples, order, group, widestAxis);
			groups.splice(widest, 1, { start: group.start, end: middle }, { start: middle, end: group.end });
		}
		return groups;
	}

	static #bestCut(samples: Float32Array, order: Uint32Array, group: TGroup, axis: number): number {
		const size = group.end - group.start;
		let total = 0;
		for (let position = group.start; position < group.end; position += 1) total += samples[order[position] * COMPONENTS_PER_SAMPLE + axis];
		let below = 0;
		let bestCut = group.start + Math.floor(size / 2);
		let bestScore = -1;
		for (let count = 1; count < size; count += 1) {
			below += samples[order[group.start + count - 1] * COMPONENTS_PER_SAMPLE + axis];
			const lowerMean = below / count;
			const upperMean = (total - below) / (size - count);
			const score = count * (size - count) * (lowerMean - upperMean) * (lowerMean - upperMean);
			if (score > bestScore) {
				bestScore = score;
				bestCut = group.start + count;
			}
		}
		return bestCut;
	}

	static #widestAxis(samples: Float32Array, order: Uint32Array, group: TGroup): { axis: number; reach: number } {
		let best = { axis: 0, reach: 0 };
		for (let axis = 0; axis < COMPONENTS_PER_SAMPLE; axis += 1) {
			let minimum = Infinity;
			let maximum = -Infinity;
			for (let position = group.start; position < group.end; position += 1) {
				const value = samples[order[position] * COMPONENTS_PER_SAMPLE + axis];
				if (value < minimum) minimum = value;
				if (value > maximum) maximum = value;
			}
			const reach = (maximum - minimum) * AXIS_WEIGHTS[axis];
			if (reach > best.reach) best = { axis, reach };
		}
		return best;
	}

	static #describe(samples: Float32Array, order: Uint32Array, group: TGroup, sampleCount: number): TExtractedColor {
		let lightness = 0;
		let greenRed = 0;
		let blueYellow = 0;
		for (let position = group.start; position < group.end; position += 1) {
			const offset = order[position] * COMPONENTS_PER_SAMPLE;
			lightness += samples[offset];
			greenRed += samples[offset + 1];
			blueYellow += samples[offset + 2];
		}
		const size = group.end - group.start;
		lightness /= size;
		greenRed /= size;
		blueYellow /= size;
		const [red, green, blue] = ColorExtractionUtils.#fromLab(lightness, greenRed, blueYellow);
		return {
			red,
			green,
			blue,
			hex: ColorExtractionUtils.#toHex(red, green, blue),
			share: size / sampleCount,
			lightness,
			chroma: Math.hypot(greenRed, blueYellow),
		};
	}

	static #toLab(red: number, green: number, blue: number): [number, number, number] {
		const linear = [red, green, blue].map((channel) => {
			const unit = channel / BYTE_MAXIMUM;
			return unit <= SRGB_TRANSFER.LINEAR_LIMIT ? unit / SRGB_TRANSFER.LINEAR_DIVISOR : Math.pow((unit + SRGB_TRANSFER.OFFSET) / SRGB_TRANSFER.SCALE, SRGB_TRANSFER.EXPONENT);
		});
		const cones = LINEAR_TO_CONES.map((row) => Math.cbrt(row[0] * linear[0] + row[1] * linear[1] + row[2] * linear[2]));
		const lab = CONES_TO_LAB.map((row) => row[0] * cones[0] + row[1] * cones[1] + row[2] * cones[2]);
		return [lab[0], lab[1], lab[2]];
	}

	static #fromLab(lightness: number, greenRed: number, blueYellow: number): [number, number, number] {
		const cones = LAB_TO_CONES.map((row) => Math.pow(row[0] * lightness + row[1] * greenRed + row[2] * blueYellow, 3));
		const linear = CONES_TO_LINEAR.map((row) => row[0] * cones[0] + row[1] * cones[1] + row[2] * cones[2]);
		const bytes = linear.map((channel) => {
			const clamped = Math.min(1, Math.max(0, channel));
			const unit = clamped <= SRGB_TRANSFER.ENCODE_LINEAR_LIMIT ? clamped * SRGB_TRANSFER.LINEAR_DIVISOR : SRGB_TRANSFER.SCALE * Math.pow(clamped, 1 / SRGB_TRANSFER.EXPONENT) - SRGB_TRANSFER.OFFSET;
			return Math.round(Math.min(1, Math.max(0, unit)) * BYTE_MAXIMUM);
		});
		return [bytes[0], bytes[1], bytes[2]];
	}

	static #toHex(red: number, green: number, blue: number): string {
		return `#${[red, green, blue].map((channel) => channel.toString(HEX_RADIX).padStart(HEX_DIGITS_PER_CHANNEL, '0')).join('')}`;
	}
}

export { ColorExtractionUtils };
