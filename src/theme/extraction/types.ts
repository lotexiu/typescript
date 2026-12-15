/** One color found in an image. */
type TExtractedColor = {
	/** Red, `0..255`. */
	readonly red: number;
	/** Green, `0..255`. */
	readonly green: number;
	/** Blue, `0..255`. */
	readonly blue: number;
	/** `#rrggbb`. */
	readonly hex: string;
	/** Fraction of the sampled pixels that fall in this color, `0..1`. The shares of one extraction add up to 1. */
	readonly share: number;
	/** Perceived lightness (OKLab L), `0` black to `1` white. */
	readonly lightness: number;
	/** Colorfulness (OKLab chroma): about `0` for grays and up to about `0.35` for vivid colors. */
	readonly chroma: number;
};

/** Options of `ColorExtractionUtils.extract`. */
type TColorExtractionOptions = {
	/** How many colors to return at most. Default `6`. */
	readonly count?: number;
	/** Pixels with an alpha below this (`0..255`) are ignored. Default `128`. */
	readonly alphaMinimum?: number;
	/** Pixels read at most; larger images are read with a regular step. Default `6000`. */
	readonly maximumSamples?: number;
};

/** Options of `ColorExtractionUtils.pickAccent`. */
type TAccentOptions = {
	/** Darkest lightness accepted for an accent, `0..1`. Default `0.35`. */
	readonly minimumLightness?: number;
	/** Lightest lightness accepted for an accent, `0..1`. Default `0.85`. */
	readonly maximumLightness?: number;
	/** Least chroma that still counts as "colorful". Default `0.04`. */
	readonly minimumChroma?: number;
};

export type { TExtractedColor, TColorExtractionOptions, TAccentOptions };
