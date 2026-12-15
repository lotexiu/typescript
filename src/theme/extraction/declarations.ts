/** @internal */
const EXTRACTION_DEFAULTS = {
	COUNT: 6,
	ALPHA_MINIMUM: 128,
	MAXIMUM_SAMPLES: 6000,
} as const;

/** @internal */
const ACCENT_DEFAULTS = {
	MINIMUM_LIGHTNESS: 0.35,
	MAXIMUM_LIGHTNESS: 0.85,
	MINIMUM_CHROMA: 0.04,
} as const;

/** @internal Pixel layout: red, green, blue, alpha. */
const CHANNELS_PER_PIXEL = 4;

/** @internal */
const COMPONENTS_PER_SAMPLE = 3;

/** @internal */
const BYTE_MAXIMUM = 255;

/** @internal sRGB transfer function. */
const SRGB_TRANSFER = {
	LINEAR_LIMIT: 0.04045,
	ENCODE_LINEAR_LIMIT: 0.0031308,
	LINEAR_DIVISOR: 12.92,
	OFFSET: 0.055,
	SCALE: 1.055,
	EXPONENT: 2.4,
} as const;

/** @internal Linear sRGB to LMS cone response (Björn Ottosson's OKLab). */
const LINEAR_TO_CONES = [
	[0.4122214708, 0.5363325363, 0.0514459929],
	[0.2119034982, 0.6806995451, 0.1073969566],
	[0.0883024619, 0.2817188376, 0.6299787005],
] as const;

/** @internal Cube-rooted cone response to OKLab. */
const CONES_TO_LAB = [
	[0.2104542553, 0.793617785, -0.0040720468],
	[1.9779984951, -2.428592205, 0.4505937099],
	[0.0259040371, 0.7827717662, -0.808675766],
] as const;

/** @internal OKLab to cube-rooted cone response. */
const LAB_TO_CONES = [
	[1, 0.3963377774, 0.2158037573],
	[1, -0.1055613458, -0.0638541728],
	[1, -0.0894841775, -1.291485548],
] as const;

/** @internal Cone response to linear sRGB. */
const CONES_TO_LINEAR = [
	[4.0767416621, -3.3077115913, 0.2309699292],
	[-1.2684380046, 2.6097574011, -0.3413193965],
	[-0.0041960863, -0.7034186147, 1.707614701],
] as const;

/** @internal How much more the green–red and blue–yellow axes weigh than lightness when deciding where a group of colors splits. */
const AXIS_WEIGHTS = [1, 1.6, 1.6] as const;

/** @internal Weight of the share in the accent score: below `1` so a vivid small area can beat a dull large one. */
const ACCENT_SHARE_EXPONENT = 0.5;

/** @internal */
const HEX_RADIX = 16;

/** @internal */
const HEX_DIGITS_PER_CHANNEL = 2;

export {
	EXTRACTION_DEFAULTS,
	ACCENT_DEFAULTS,
	CHANNELS_PER_PIXEL,
	COMPONENTS_PER_SAMPLE,
	BYTE_MAXIMUM,
	SRGB_TRANSFER,
	LINEAR_TO_CONES,
	CONES_TO_LAB,
	LAB_TO_CONES,
	CONES_TO_LINEAR,
	AXIS_WEIGHTS,
	ACCENT_SHARE_EXPONENT,
	HEX_RADIX,
	HEX_DIGITS_PER_CHANNEL,
};
