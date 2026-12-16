import { APCA_CONSTANTS } from './declarations';
import { ColorParseUtils } from './parse/utils';
import { ColorSerializeUtils } from './serialize/utils';
import { ColorSpaceUtils } from './space/utils';
import type { TColorChannels, TColorData, TColorInput, TColorMixOptions, TColorSpaceId, TColorStringOptions, TContrastAlgorithm } from './types';

/**
 * A color in a given CSS color space: parses CSS colors, converts, maps into gamut (CSS Color 4 algorithm),
 * measures contrast, mixes and writes CSS back.
 */
class Color {
	/** Space the coordinates belong to. */
	readonly space: TColorSpaceId;
	/** Coordinates in `space`. */
	coords: TColorChannels;
	/** Opacity `0..1`. */
	alpha: number;

	/** From a CSS color (`#336699`, `oklch(0.7 0.1 150)`, `tomato`...), another color or `{ space, coords, alpha }`. */
	constructor(input: TColorInput);
	/** From coordinates in a given space. */
	constructor(space: TColorSpaceId, coords: Readonly<TColorChannels>, alpha?: number);
	constructor(input: TColorInput, coords?: Readonly<TColorChannels>, alpha?: number) {
		const data: TColorData =
			coords !== undefined ? { space: input as TColorSpaceId, coords, alpha } : typeof input === 'string' ? ColorParseUtils.parse(input) : input;
		ColorSpaceUtils.definition(data.space);
		this.space = data.space;
		this.coords = [...data.coords] as TColorChannels;
		this.alpha = data.alpha ?? 1;
	}

	/** Relative luminance (CIE Y). */
	get luminance(): number {
		return ColorSpaceUtils.convert(this.coords, this.space, 'xyz-d65')[1] ?? 0;
	}

	/** Independent copy. */
	clone(): Color {
		return new Color(this.space, this.coords, this.alpha);
	}

	/** The same color in another space. */
	to(space: TColorSpaceId): Color {
		return new Color(space, ColorSpaceUtils.convert(this.coords, this.space, space), this.alpha);
	}

	/** Whether the color can be shown in the gamut of `space` (its own by default). */
	inGamut(space: TColorSpaceId = this.space): boolean {
		return ColorSpaceUtils.isInGamut(this.coords, this.space, space, 0);
	}

	/** A copy that fits the gamut of `space` (its own by default), lowering chroma instead of clipping channels. */
	toGamut(space: TColorSpaceId = this.space): Color {
		return new Color(this.space, ColorSpaceUtils.toGamut(this.coords, this.space, space), this.alpha);
	}

	/**
	 * Contrast of this color, as text, over `background`. `WCAG21` is `1..21` and symmetric; `APCA` is the signed
	 * `Lc` value, positive for dark text on a light background.
	 */
	contrast(background: Color, algorithm: TContrastAlgorithm = 'WCAG21'): number {
		if (algorithm === 'APCA') return Color.#apca(this, background);
		const own = Math.max(this.luminance, 0);
		const other = Math.max(background.luminance, 0);
		return (Math.max(own, other) + 0.05) / (Math.min(own, other) + 0.05);
	}

	/** Interpolation towards `other` (`amount` `0..1`), the shorter way around the hue circle. */
	mix(other: Color, amount = 0.5, { space = 'oklch' }: TColorMixOptions = {}): Color {
		const first = this.to(space).toGamut();
		const second = other.to(space).toGamut();
		const { hueIndex } = ColorSpaceUtils.definition(space);
		if (hueIndex !== undefined) Color.#alignHues(first.coords, second.coords, hueIndex);
		const interpolate = (start: number | null, end: number | null) => (start ?? 0) + ((end ?? 0) - (start ?? 0)) * amount;
		const coords = first.coords.map((start, index) => interpolate(start, second.coords[index])) as TColorChannels;
		return new Color(space, coords, interpolate(first.alpha, second.alpha));
	}

	/** CSS text in the color's own space, or `#rrggbb` with `{ format: 'hex' }`; always inside the gamut. */
	toString(options?: TColorStringOptions): string {
		return ColorSerializeUtils.toText(this.coords, this.space, this.alpha, options);
	}

	static #alignHues(first: TColorChannels, second: TColorChannels, hueIndex: number): void {
		const firstHue = first[hueIndex] ?? second[hueIndex];
		const secondHue = second[hueIndex] ?? first[hueIndex];
		if (firstHue === null || secondHue === null) return;
		let start = ((firstHue % 360) + 360) % 360;
		let end = ((secondHue % 360) + 360) % 360;
		if (end - start > 180) start += 360;
		else if (end - start < -180) end += 360;
		first[hueIndex] = start;
		second[hueIndex] = end;
	}

	static #screenLuminance(color: Color): number {
		const { RED_WEIGHT, GREEN_WEIGHT, BLUE_WEIGHT, GAMMA, BLACK_THRESHOLD, BLACK_CLAMP } = APCA_CONSTANTS;
		const [red, green, blue] = ColorSpaceUtils.convert(color.coords, color.space, 'srgb').map(
			(channel) => Math.sign(channel ?? 0) * Math.abs(channel ?? 0) ** GAMMA
		);
		const luminance = red * RED_WEIGHT + green * GREEN_WEIGHT + blue * BLUE_WEIGHT;
		return luminance >= BLACK_THRESHOLD ? luminance : luminance + (BLACK_THRESHOLD - luminance) ** BLACK_CLAMP;
	}

	static #apca(text: Color, background: Color): number {
		const constants = APCA_CONSTANTS;
		const textLuminance = Color.#screenLuminance(text);
		const backgroundLuminance = Color.#screenLuminance(background);
		if (Math.abs(backgroundLuminance - textLuminance) < constants.MINIMUM_DIFFERENCE) return 0;
		const isDarkOnLight = backgroundLuminance > textLuminance;
		const difference = isDarkOnLight
			? backgroundLuminance ** constants.NORMAL_BACKGROUND - textLuminance ** constants.NORMAL_TEXT
			: backgroundLuminance ** constants.REVERSE_BACKGROUND - textLuminance ** constants.REVERSE_TEXT;
		const contrast = difference * constants.SCALE;
		if (Math.abs(contrast) < constants.LOW_CLIP) return 0;
		return (contrast > 0 ? contrast - constants.OFFSET : contrast + constants.OFFSET) * 100;
	}
}

export { Color };
