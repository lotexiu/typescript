import type { TColorChannels, TColorSpaceId } from '../types';
import { COLOR_SPACES, GAMUT_MAPPING } from './declarations';

/** @internal */
class ColorSpaceUtils {
	static readonly #paths = new Map<TColorSpaceId, readonly TColorSpaceId[]>();

	static convert(channels: Readonly<TColorChannels>, from: TColorSpaceId, to: TColorSpaceId): TColorChannels {
		if (from === to) return [...channels] as TColorChannels;
		const fromPath = ColorSpaceUtils.#path(from);
		const toPath = ColorSpaceUtils.#path(to);
		let shared = 0;
		while (shared + 1 < fromPath.length && shared + 1 < toPath.length && fromPath[shared + 1] === toPath[shared + 1]) shared++;
		let result = channels.map((channel) => channel ?? 0) as TColorChannels;
		for (let index = fromPath.length - 1; index > shared; index--) result = COLOR_SPACES[fromPath[index]].toBase!(result);
		for (let index = shared + 1; index < toPath.length; index++) result = COLOR_SPACES[toPath[index]].fromBase!(result);
		return result;
	}

	static definition(space: TColorSpaceId) {
		if (!Object.hasOwn(COLOR_SPACES, space)) throw new RangeError(`Espaço de cor desconhecido: ${space}`);
		return COLOR_SPACES[space];
	}

	static isInGamut(channels: Readonly<TColorChannels>, from: TColorSpaceId, space: TColorSpaceId, tolerance: number): boolean {
		const { gamutSpace } = ColorSpaceUtils.definition(space);
		if (gamutSpace === undefined) return true;
		const inside = ColorSpaceUtils.convert(ColorSpaceUtils.convert(channels, from, space), space, gamutSpace);
		return inside.every((channel) => channel === null || (channel >= -tolerance && channel <= 1 + tolerance));
	}

	static toGamut(channels: Readonly<TColorChannels>, from: TColorSpaceId, space: TColorSpaceId): TColorChannels {
		if (ColorSpaceUtils.isInGamut(channels, from, space, 0)) return [...channels] as TColorChannels;
		return ColorSpaceUtils.convert(ColorSpaceUtils.#reduceChroma(channels, from, space), space, from);
	}

	static #reduceChroma(channels: Readonly<TColorChannels>, from: TColorSpaceId, space: TColorSpaceId): TColorChannels {
		const { ranges } = ColorSpaceUtils.definition(space);
		if (ranges === undefined) return ColorSpaceUtils.convert(channels, from, space);
		const origin = ColorSpaceUtils.convert(channels, from, 'oklch');
		const lightness = origin[0] ?? 0;
		if (lightness >= 1) return ColorSpaceUtils.convert([1, 0, 0], 'oklab', space);
		if (lightness <= 0) return ColorSpaceUtils.convert([0, 0, 0], 'oklab', space);
		if (ColorSpaceUtils.isInGamut(origin, 'oklch', space, 0)) return ColorSpaceUtils.convert(origin, 'oklch', space);

		const { JUST_NOTICEABLE_DIFFERENCE, PRECISION } = GAMUT_MAPPING;
		const current = [...origin] as TColorChannels;
		const clip = () =>
			ColorSpaceUtils.convert(current, 'oklch', space).map((channel, index) => {
				const range = ranges[index];
				return range === undefined ? channel : Math.max(range[0], Math.min(range[1], channel ?? 0));
			}) as TColorChannels;
		let minimum = 0;
		let maximum = origin[1] ?? 0;
		let isMinimumInGamut = true;
		let clipped = clip();
		if (ColorSpaceUtils.#difference(clipped, space, current) < JUST_NOTICEABLE_DIFFERENCE) return clipped;

		while (maximum - minimum > PRECISION) {
			const chroma = (minimum + maximum) / 2;
			current[1] = chroma;
			if (isMinimumInGamut && ColorSpaceUtils.isInGamut(current, 'oklch', space, 0)) {
				minimum = chroma;
				continue;
			}
			clipped = clip();
			const difference = ColorSpaceUtils.#difference(clipped, space, current);
			if (difference >= JUST_NOTICEABLE_DIFFERENCE) {
				maximum = chroma;
				continue;
			}
			if (JUST_NOTICEABLE_DIFFERENCE - difference < PRECISION) break;
			isMinimumInGamut = false;
			minimum = chroma;
		}
		return clipped;
	}

	static #difference(clipped: TColorChannels, space: TColorSpaceId, current: TColorChannels): number {
		const first = ColorSpaceUtils.convert(clipped, space, 'oklab');
		const second = ColorSpaceUtils.convert(current, 'oklch', 'oklab');
		return Math.sqrt(first.reduce<number>((total, channel, index) => total + ((channel ?? 0) - (second[index] ?? 0)) ** 2, 0));
	}

	static #path(space: TColorSpaceId): readonly TColorSpaceId[] {
		let path = ColorSpaceUtils.#paths.get(space);
		if (path === undefined) {
			const { base } = ColorSpaceUtils.definition(space);
			path = base === undefined ? [space] : [...ColorSpaceUtils.#path(base), space];
			ColorSpaceUtils.#paths.set(space, path);
		}
		return path;
	}
}

export { ColorSpaceUtils };
