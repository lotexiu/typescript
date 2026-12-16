import type { TColorSpaceId } from '../types';
import { SRGB_TO_XYZ, XYZ_TO_SRGB, P3_TO_XYZ, XYZ_TO_P3, D65_TO_D50, D50_TO_D65, LAB_ACHROMATIC_LIMIT, OKLAB_ACHROMATIC_LIMIT } from './conversion/declarations';
import { ColorConversionUtils } from './conversion/utils';
import type { TChannelRange, TColorSpaceDefinition } from './types';

/** @internal */
const UNIT_RANGE: TChannelRange = [0, 1];
/** @internal */
const PERCENT_RANGE: TChannelRange = [0, 100];
/** @internal */
const RGB_RANGES = [UNIT_RANGE, UNIT_RANGE, UNIT_RANGE];
/** @internal */
const HUE_BASED_RANGES = [undefined, PERCENT_RANGE, PERCENT_RANGE];

/** @internal */
const COLOR_SPACES: Readonly<Record<TColorSpaceId, TColorSpaceDefinition>> = {
	'xyz-d65': { cssFunction: 'color', cssIdentifier: 'xyz-d65' },
	'xyz-d50': {
		base: 'xyz-d65',
		fromBase: (channels) => ColorConversionUtils.multiply(D65_TO_D50, channels),
		toBase: (channels) => ColorConversionUtils.multiply(D50_TO_D65, channels),
		cssFunction: 'color',
		cssIdentifier: 'xyz-d50',
	},
	lab: { base: 'xyz-d50', fromBase: ColorConversionUtils.xyzToLab, toBase: ColorConversionUtils.labToXyz, cssFunction: 'lab', percentageScales: [1] },
	lch: {
		base: 'lab',
		fromBase: (channels) => ColorConversionUtils.toPolar(channels, LAB_ACHROMATIC_LIMIT),
		toBase: ColorConversionUtils.fromPolar,
		hueIndex: 2,
		cssFunction: 'lch',
		percentageScales: [1],
	},
	oklab: { base: 'xyz-d65', fromBase: ColorConversionUtils.xyzToOklab, toBase: ColorConversionUtils.oklabToXyz, cssFunction: 'oklab', percentageScales: [100] },
	oklch: {
		base: 'oklab',
		fromBase: (channels) => ColorConversionUtils.toPolar(channels, OKLAB_ACHROMATIC_LIMIT),
		toBase: ColorConversionUtils.fromPolar,
		hueIndex: 2,
		cssFunction: 'oklch',
		percentageScales: [100],
	},
	'srgb-linear': {
		base: 'xyz-d65',
		fromBase: (channels) => ColorConversionUtils.multiply(XYZ_TO_SRGB, channels),
		toBase: (channels) => ColorConversionUtils.multiply(SRGB_TO_XYZ, channels),
		gamutSpace: 'srgb-linear',
		ranges: RGB_RANGES,
		cssFunction: 'color',
		cssIdentifier: 'srgb-linear',
	},
	srgb: {
		base: 'srgb-linear',
		fromBase: ColorConversionUtils.encodeGamma,
		toBase: ColorConversionUtils.decodeGamma,
		gamutSpace: 'srgb',
		ranges: RGB_RANGES,
		cssFunction: 'rgb',
		percentageScales: [100, 100, 100],
	},
	'p3-linear': {
		base: 'xyz-d65',
		fromBase: (channels) => ColorConversionUtils.multiply(XYZ_TO_P3, channels),
		toBase: (channels) => ColorConversionUtils.multiply(P3_TO_XYZ, channels),
		gamutSpace: 'p3-linear',
		ranges: RGB_RANGES,
		cssFunction: 'color',
		cssIdentifier: 'display-p3-linear',
	},
	p3: { base: 'p3-linear', fromBase: ColorConversionUtils.encodeGamma, toBase: ColorConversionUtils.decodeGamma, gamutSpace: 'p3', ranges: RGB_RANGES, cssFunction: 'color', cssIdentifier: 'display-p3' },
	hsl: {
		base: 'srgb',
		fromBase: ColorConversionUtils.srgbToHsl,
		toBase: ColorConversionUtils.hslToSrgb,
		gamutSpace: 'srgb',
		ranges: HUE_BASED_RANGES,
		hueIndex: 0,
		cssFunction: 'hsl',
		percentageScales: [undefined, 1, 1],
	},
	hsv: { base: 'srgb', fromBase: ColorConversionUtils.srgbToHsv, toBase: ColorConversionUtils.hsvToSrgb, gamutSpace: 'srgb', ranges: HUE_BASED_RANGES, hueIndex: 0, cssFunction: 'color', cssIdentifier: '--hsv' },
	hwb: {
		base: 'hsv',
		fromBase: ColorConversionUtils.hsvToHwb,
		toBase: ColorConversionUtils.hwbToHsv,
		gamutSpace: 'srgb',
		ranges: HUE_BASED_RANGES,
		hueIndex: 0,
		cssFunction: 'hwb',
		percentageScales: [undefined, 1, 1],
	},
};

/** @internal */
const GAMUT_MAPPING = {
	JUST_NOTICEABLE_DIFFERENCE: 0.02,
	PRECISION: 0.0001,
	TOLERANCE: 0.000075,
} as const;

export { COLOR_SPACES, GAMUT_MAPPING };
