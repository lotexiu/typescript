import type { Color } from './model';

/** The color object `Palette.get` returns. */
type TColor = Color;

/** Color spaces a `Color` can be in or convert to. `p3` is CSS `display-p3`. */
type TColorSpaceId = 'srgb' | 'srgb-linear' | 'p3' | 'p3-linear' | 'hsl' | 'hsv' | 'hwb' | 'lab' | 'lch' | 'oklab' | 'oklch' | 'xyz-d65' | 'xyz-d50';

/** The three coordinates of a color. `null` is CSS `none`, e.g. the hue of a gray. */
type TColorChannels = [number | null, number | null, number | null];

/** A color given as plain data. */
type TColorData = {
	/** Space the coordinates belong to. */
	readonly space: TColorSpaceId;
	/** Coordinates in that space. */
	readonly coords: Readonly<TColorChannels>;
	/** Opacity `0..1`, `1` by default. */
	readonly alpha?: number;
};

/** What a `Color` can be built from: a CSS color, another `Color` or plain data. */
type TColorInput = string | Color | TColorData;

/** Options of `Color.toString`. */
type TColorStringOptions = {
	/** `hex` for `#rrggbb`; otherwise the CSS function of the color's own space. */
	readonly format?: 'hex';
	/** Significant digits, `5` by default. */
	readonly precision?: number;
};

/** Options of `Color.mix`. */
type TColorMixOptions = {
	/** Space the interpolation happens in, `oklch` by default. */
	readonly space?: TColorSpaceId;
};

/** Text formats `ColorUtils.toString` can produce. */
type TColorFormat = 'hex' | 'rgb' | 'hsl' | 'oklch' | 'p3';

/** Contrast measures `Color.contrast` knows. */
type TContrastAlgorithm = 'WCAG21' | 'APCA';

/**
 * How "readable one color is over another" becomes a number — bigger is more readable. `WCAG21` is `1..21`,
 * `APCA` is `Lc` (`0..~108`); thresholds are only comparable within the same metric. A function plugs in any other.
 */
type TContrastMetric = TContrastAlgorithm | ((foreground: TColor, background: TColor) => number);

export type {
	TColor,
	TColorSpaceId,
	TColorChannels,
	TColorData,
	TColorInput,
	TColorStringOptions,
	TColorMixOptions,
	TColorFormat,
	TContrastAlgorithm,
	TContrastMetric,
};
