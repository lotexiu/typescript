import { COLOR_PRECISION } from '../declarations';
import { COLOR_SPACES, GAMUT_MAPPING } from '../space/declarations';
import { ColorSpaceUtils } from '../space/utils';
import type { TColorChannels, TColorSpaceId, TColorStringOptions } from '../types';

/** @internal */
class ColorSerializeUtils {
	static toText(channels: Readonly<TColorChannels>, space: TColorSpaceId, alpha: number, options: TColorStringOptions = {}): string {
		const { format, precision = COLOR_PRECISION } = options;
		const target: TColorSpaceId = format === 'hex' ? 'srgb' : space;
		let values = ColorSpaceUtils.convert(channels, space, target);
		if (!ColorSpaceUtils.isInGamut(values, target, target, GAMUT_MAPPING.TOLERANCE)) values = ColorSpaceUtils.toGamut(values, target, target);
		if (format === 'hex') return ColorSerializeUtils.#hexadecimal(values, alpha);

		const { cssFunction, cssIdentifier, percentageScales } = COLOR_SPACES[target];
		const parts = values.map((value, index) => {
			const scale = percentageScales?.[index];
			if (value === null) return 'none';
			return scale === undefined ? `${ColorSerializeUtils.#round(value, precision)}` : `${ColorSerializeUtils.#round(value * scale, precision)}%`;
		});
		if (cssIdentifier !== undefined) parts.unshift(cssIdentifier);
		const opacity = alpha < 1 ? ` / ${ColorSerializeUtils.#round(alpha, precision)}` : '';
		return `${cssFunction}(${parts.join(' ')}${opacity})`;
	}

	static #hexadecimal(channels: TColorChannels, alpha: number): string {
		const bytes = [...channels, ...(alpha < 1 ? [alpha] : [])].map((value) => Math.round((value ?? 0) * 255));
		const isShort = bytes.every((byte) => byte % 17 === 0);
		return `#${bytes.map((byte) => (isShort ? (byte / 17).toString(16) : byte.toString(16).padStart(2, '0'))).join('')}`;
	}

	static #round(value: number, precision: number): number {
		if (value === 0) return 0;
		const integer = Math.trunc(value);
		const integerDigits = integer && precision ? Math.trunc(Math.log10(Math.abs(integer))) + 1 : 0;
		const multiplier = 10 ** (precision - integerDigits);
		return Math.floor(value * multiplier + 0.5) / multiplier;
	}
}

export { ColorSerializeUtils };
