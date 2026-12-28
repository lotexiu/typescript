import { describe, it, expect } from 'vitest';
import { Theme } from '@ts/theme/model';
import { ColorUtils } from '@ts/theme/color/utils';
import { PALETTES_TYPES } from '@ts/theme/palette/presets';
import { StylePreset } from '@ts/theme/preset/model';

const MODES = ['dark', 'light'] as const;

function ratio(theme: { roles: () => unknown }, foreground: string, background: string): number {
	const roles = theme.roles() as unknown as Record<string, Parameters<typeof ColorUtils.contrast>[0]>;
	return ColorUtils.contrast(roles[foreground], roles[background]);
}

describe('StylePreset', () => {
	it('builds a usable style from a name and a color', () => {
		const preset = new StylePreset({ name: 'lavender', accent: PALETTES_TYPES.Light.LAVENDER });
		const theme = new Theme({ style: preset.style });
		const tokens = theme.tokens() as Record<string, string>;
		expect(preset.style.name).toBe('lavender');
		expect(tokens.radius).toBe('8px');
		expect(tokens.gap).toBe('14px');
		expect(tokens['motion-duration']).toBe('180ms');
		expect(Object.keys(tokens)).toContain('text-on-background');
	});

	it('meets the required contrast with every ready palette in both modes', () => {
		const palettes = Object.values(PALETTES_TYPES).flatMap((group) => Object.values(group));
		const failures: string[] = [];
		for (const palette of palettes) {
			const theme = new Theme({ style: new StylePreset({ name: 'probe', accent: palette }).style });
			for (const mode of MODES) {
				theme.mode.set(mode);
				for (const check of theme.checks()) if (!check.passed) failures.push(`${palette.name()} ${mode} ${String(check.role)}`);
			}
		}
		expect(failures).toEqual([]);
	});

	it('raises contrast in both modes when the contrast setting goes up', () => {
		const theme = new Theme({ style: new StylePreset({ name: 'probe', accent: '#3b82f6' }).style });
		for (const mode of MODES) {
			theme.mode.set(mode);
			theme.contrast.set(-1);
			const low = ratio(theme, 'muted', 'surface');
			theme.contrast.set(1);
			expect(ratio(theme, 'muted', 'surface')).toBeGreaterThan(low);
		}
	});

	it('keeps the outline apart from every surface, more so as contrast goes up', () => {
		const surfaces = ['background', 'surface', 'raised'];
		const tones = [{}, { outline: { dark: 6, light: 100 } }, { surface: () => 90, outline: 70 }];
		for (const chosen of tones) {
			const theme = new Theme({ style: new StylePreset({ name: 'probe', accent: '#3b82f6', tones: chosen }).style });
			for (const mode of MODES) {
				theme.mode.set(mode);
				const [low, standard, high] = [-1, 0, 1].map((contrast) => {
					theme.contrast.set(contrast);
					return ratio(theme, 'outline', 'surface');
				});
				if (chosen.outline === undefined) expect(low).toBeLessThan(standard);
				expect(high).toBeGreaterThan(standard);
			}
		}
		const theme = new Theme({ style: new StylePreset({ name: 'probe', accent: '#3b82f6' }).style, contrast: 1 });
		for (const mode of MODES) {
			theme.mode.set(mode);
			for (const surface of surfaces) expect(ratio(theme, 'outline', surface)).toBeGreaterThan(3);
		}
	});

	it('changes only the tones given', () => {
		const standard = new Theme({ style: new StylePreset({ name: 'probe', accent: '#3b82f6' }).style });
		const darker = new Theme({ style: new StylePreset({ name: 'probe', accent: '#3b82f6', tones: { background: { dark: 2, light: 94 } } }).style });
		const read = (theme: { tokens: () => unknown }) => theme.tokens() as Record<string, string>;
		expect(read(darker).bg).not.toBe(read(standard).bg);
		expect(read(darker).surface).toBe(read(standard).surface);
	});

	it('merges adjustments, lets one be replaced and hands their values to the extra tokens', () => {
		const preset = new StylePreset({
			name: 'probe',
			accent: '#3b82f6',
			adjustments: {
				animated: { kind: 'toggle', label: 'Animações', default: false },
				glow: { kind: 'toggle', label: 'Glow', default: true },
			},
			tokens: ({ adjustments, color }) => ({ glow: adjustments.glow ? color('accent', 0.5) : 'none', radius: '0px' }),
		});
		const theme = new Theme({ style: preset.style });
		const tokens = theme.tokens() as Record<string, string>;
		expect(Object.keys(preset.style.adjustments)).toEqual(['roundness', 'density', 'animated', 'glow']);
		expect(preset.style.adjustments.animated.label).toBe('Animações');
		expect(tokens['motion-duration']).toBe('0ms');
		expect(tokens.glow).not.toBe('none');
		expect(tokens.radius).toBe('0px');
	});

	it('offers exactly the adjustments a function returns and keeps the default tokens of the others', () => {
		const preset = new StylePreset({ name: 'probe', accent: '#3b82f6', adjustments: ({ density }) => ({ density }), tokens: ({ adjustments }) => ({ spacing: adjustments.density }) });
		const theme = new Theme({ style: preset.style });
		const tokens = theme.tokens() as Record<string, string>;
		expect(Object.keys(preset.style.adjustments)).toEqual(['density']);
		expect([tokens.radius, tokens['motion-duration'], tokens.spacing]).toEqual(['8px', '180ms', 'comfortable']);
		theme.setAdjustments({ density: 'compact' });
		expect((theme.tokens() as Record<string, string>).gap).toBe('8px');
		expect(() => theme.setAdjustments({ roundness: 2 } as never)).toThrow();
	});

	it('mixes standard and own adjustments in a function', () => {
		const frost = { kind: 'range', label: 'Frost', default: 4, min: 0, max: 8, step: 1 } as const;
		const preset = new StylePreset({
			name: 'probe',
			accent: '#3b82f6',
			adjustments: ({ roundness }) => ({ roundness: { ...roundness, label: 'Corners', default: 0 }, frost }),
			tokens: ({ adjustments }) => ({ blur: `${adjustments.frost}px` }),
		});
		const tokens = new Theme({ style: preset.style }).tokens() as Record<string, string>;
		expect(preset.style.adjustments.roundness.label).toBe('Corners');
		expect([tokens.radius, tokens.blur]).toEqual(['0px', '4px']);
	});

	it('can offer nothing to adjust', () => {
		const preset = new StylePreset({ name: 'probe', accent: '#3b82f6', adjustments: () => ({}) });
		expect(Object.keys(preset.style.adjustments)).toEqual([]);
		expect((new Theme({ style: preset.style }).tokens() as Record<string, string>).gap).toBe('14px');
	});

	it('gives pure gray surfaces when asked and new palettes for another accent', () => {
		const preset = new StylePreset({ name: 'probe', accent: '#3b82f6', surfaces: 'neutral' });
		const theme = new Theme({ style: preset.style });
		const surface = () => (theme.roles() as unknown as Record<string, { to: (space: string) => { coords: number[] } }>).surface.to('oklch').coords[1];
		expect(surface()).toBeLessThan(0.001);
		const before = (theme.tokens() as Record<string, string>).accent;
		theme.palettes.set(preset.palettes('#e8590c'));
		expect((theme.tokens() as Record<string, string>).accent).not.toBe(before);
		theme.palettes.set(preset.palettes());
		expect((theme.tokens() as Record<string, string>).accent).toBe(before);
	});

	it('takes other palettes for the status roles', () => {
		const standard = new Theme({ style: new StylePreset({ name: 'probe', accent: '#3b82f6' }).style });
		const pink = new Theme({ style: new StylePreset({ name: 'probe', accent: '#3b82f6', status: { danger: '#b5174f' } }).style });
		expect((pink.tokens() as Record<string, string>).danger).not.toBe((standard.tokens() as Record<string, string>).danger);
	});
});
