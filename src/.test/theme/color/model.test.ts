import { describe, it, expect } from 'vitest';
import Reference from 'colorjs.io';
import { Color } from '@ts/theme/color/model';
import { ColorUtils } from '@ts/theme/color/utils';
import { NAMED_COLORS } from '@ts/theme/color/parse/declarations';
import type { TColorSpaceId } from '@ts/theme/color/types';
import { Random } from '@ts/random/model';
import { TonalPalette } from '@ts/theme/palette/model';

const SPACES: TColorSpaceId[] = ['srgb', 'srgb-linear', 'p3', 'hsl', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'xyz-d65'];

const WRITTEN = [
	'#336699', '#fff', '#000', '#808080', '#33669980', '#0f08', 'transparent', 'rgb(10 20 30)', 'rgb(10, 20, 30)', 'rgba(10, 20, 30, 0.5)',
	'rgb(100% 0% 0% / 25%)', 'rgb(300 -20 0)', 'hsl(120 50% 40%)', 'hsl(120, 50%, 40%)', 'hsl(0.5turn 20% 90%)', 'hwb(90 10% 20%)', 'hwb(90 80% 80%)',
	'oklch(0.7 0.4 150)', 'oklch(70% 0.1 150 / 50%)', 'oklch(50% 50% 30deg)', 'oklch(1.2 0.1 30)', 'oklch(0 0.1 30)', 'oklch(0.5 0 none)',
	'oklab(0.5 0.1 -0.1)', 'oklab(50% 100% -50%)', 'lab(50 20 -30)', 'lab(80% -100% 100%)', 'lch(50 30 200)', 'lch(50% 100% 400)',
	'color(display-p3 1 0 0)', 'color(srgb 0.2 0.4 0.6 / 0.3)', 'color(srgb-linear 0.5 0.5 0.5)', 'color(xyz 0.3 0.4 0.5)',
];

function inputs(): string[] {
	const random = new Random(7);
	const channel = (maximum: number) => Number((random.uniform() * maximum).toFixed(4));
	const generated = Array.from({ length: 150 }, () => [
		`#${Math.floor(random.uniform() * 0xffffff).toString(16).padStart(6, '0')}`,
		`oklch(${channel(1)} ${channel(0.4)} ${channel(360)})`,
		`lab(${channel(100)} ${channel(250) - 125} ${channel(250) - 125})`,
		`hsl(${channel(360)} ${channel(100)}% ${channel(100)}% / ${channel(1)})`,
	]).flat();
	return [...WRITTEN, ...Object.keys(NAMED_COLORS), ...generated];
}

const written = (color: InstanceType<typeof Reference>, space: TColorSpaceId) => color.to(space).clone().toString();

describe('Color compared with colorjs.io', () => {
	const colors = inputs().map((input) => ({ input, own: new Color(input), reference: new Reference(input) }));

	it('parses and converts to every space with the same text', () => {
		const differences = colors.flatMap(({ input, own, reference }) =>
			SPACES.filter((space) => own.to(space).toString() !== written(reference, space)).map(
				(space) => `${input} → ${space}: ${own.to(space).toString()} ≠ ${written(reference, space)}`
			)
		);
		expect(differences).toEqual([]);
	});

	it('writes the same hex and reports the same gamut', () => {
		for (const { own, reference } of colors) {
			expect(own.toString({ format: 'hex' })).toBe(reference.toString({ format: 'hex' }));
			expect(own.inGamut('srgb')).toBe(reference.inGamut('srgb', { epsilon: 0 }));
		}
	});

	it('maps into gamut to the same coordinates', () => {
		for (const { own, reference } of colors) {
			for (const space of ['srgb', 'p3', 'hsl'] as const) {
				const expected = reference.clone().toGamut({ space }).to(space).coords;
				own.toGamut(space).to(space).coords.forEach((value, index) => expect(value ?? 0).toBeCloseTo(expected[index] ?? 0, 9));
			}
		}
	});

	it('measures the same WCAG and APCA contrast', () => {
		colors.forEach(({ own, reference }, index) => {
			const background = colors[(index * 7 + 3) % colors.length];
			expect(own.contrast(background.own)).toBeCloseTo(reference.contrast(background.reference, 'WCAG21'), 9);
			expect(own.contrast(background.own, 'APCA')).toBeCloseTo(background.reference.contrast(reference, 'APCA'), 9);
		});
	});

	it('mixes to the same color in oklch, oklab and srgb', () => {
		colors.forEach(({ input, own, reference }, index) => {
			const other = colors[(index * 11 + 5) % colors.length];
			for (const space of ['oklch', 'oklab', 'srgb'] as const) {
				const expected = reference.mix(other.reference, 0.3, { space }).toString();
				expect(own.mix(other.own, 0.3, { space }).toString(), `${input} + ${other.input} em ${space}`).toBe(expected);
			}
		});
	});

	it('generates the same tonal palettes', () => {
		for (const seed of ['#1a5fb4', '#c0392b', '#808080', '#ffffff', 'oklch(0.6 0.35 145)']) {
			const palette = new TonalPalette(seed, 'seed');
			const [, chroma, hue] = new Reference(seed).to('oklch').coords;
			for (let tone = 0; tone <= 100; tone++) {
				const expected = new Reference('oklch', [tone / 100, chroma, hue]);
				expect(palette.get(tone).toString()).toBe(expected.toString());
				expect(ColorUtils.toHex(palette.get(tone))).toBe(expected.toString({ format: 'hex' }));
			}
		}
	});
});

describe('Color', () => {
	it('treats the foreground as the text in APCA', () => {
		const black = new Color('#000');
		const white = new Color('#fff');
		expect(black.contrast(white, 'APCA')).toBeCloseTo(106.04, 1);
		expect(white.contrast(black, 'APCA')).toBeCloseTo(-107.88, 1);
		expect(ColorUtils.contrast(white, black, 'APCA')).toBeCloseTo(107.88, 1);
	});

	it('never changes itself when mapping into a gamut', () => {
		const palette = new TonalPalette('#00f5ff', 'cyan');
		const before = palette.get(80).toString();
		expect(palette.rangeTo(80, 'srgb').space).toBe('srgb');
		expect(palette.get(80).toString()).toBe(before);
	});

	it('rejects what is not a color', () => {
		for (const input of ['', '#12', 'notacolor', 'rgb(1 2)', 'rgb(a b c)', 'color(foo 1 1 1)', 'hsl(10% 10% 10%)']) {
			expect(() => new Color(input), input).toThrow(TypeError);
		}
		expect(() => new Color({ space: 'cmyk' as TColorSpaceId, coords: [0, 0, 0] })).toThrow(RangeError);
	});
});
