import { DefinitionUtils } from '@ts/headless/definition/utils';
import { ColorUtils } from '../color/utils';
import { PaletteFactory } from '../factory/model';
import type { TPaletteSeed } from '../factory/types';
import { Palette, TonalPalette } from '../palette/model';
import { PALETTES_TYPES } from '../palette/presets';
import type { TRoleContext, TRoleTone } from '../role/types';
import { ThemeStyle } from '../style/model';
import {
	MAXIMUM_TONE,
	MIDDLE_TONE,
	PRESET_ACCENT_LABEL,
	PRESET_ADJUSTMENTS,
	PRESET_CONTRAST_REACH,
	PRESET_OUTLINE_REACH,
	PRESET_SIZES,
	PRESET_SURFACE_CHROMA,
	PRESET_TONES,
} from './declarations';
import type { TPresetAdjustmentChoice, TPresetAdjustments, TPresetPalette, TPresetRole, TPresetRoleRules, TPresetTokenContext, TStylePresetOptions } from './types';

/**
 * A complete `ThemeStyle` from a name and a color: roles with required contrast, roundness, density and animation adjustments, and
 * design tokens ready to become CSS variables (`bg`, `surface`, `raised`, `outline`, `text`, `text-on-background`, `muted`,
 * `accent`, `accent-soft`, `on-accent`, `danger`, `success`, `warning`, `radius`, `gap`, `motion-duration`). Change only what
 * differs through the options; write a `ThemeStyle` by hand when the style needs other roles or palettes.
 * @example
 * const lavender = new StylePreset({ name: 'lavender', accent: PALETTES_TYPES.Light.LAVENDER })
 * const theme = new Theme({ style: lavender.style, mode: 'dark' })
 * theme.palettes.set(lavender.palettes('#e8590c'))
 * @example
 * const square = new StylePreset({ name: 'square', accent: '#1a6f78', adjustments: ({ density }) => ({ density }), tokens: () => ({ radius: '0px' }) })
 */
class StylePreset<
	const Name extends string = string,
	const Components extends Record<string, unknown> = Record<string, unknown>,
	const Choice extends TPresetAdjustmentChoice = Record<never, never>
> {
	/** The style, to give to a `Theme`. */
	readonly style: ThemeStyle<Components, Name, Record<TPresetPalette, Palette>, TPresetRoleRules, TPresetAdjustments<Choice>, Record<string, string>>;
	/** The factory behind the palettes, with the accent as its only seed, for a UI that edits it. */
	readonly factory;

	constructor(options: TStylePresetOptions<Name, Components, Choice>) {
		const chroma = typeof options.surfaces === 'number' ? options.surfaces : PRESET_SURFACE_CHROMA[options.surfaces ?? 'tinted'];
		this.factory = new PaletteFactory({
			seeds: { accent: { label: options.accentLabel ?? PRESET_ACCENT_LABEL, default: options.accent } },
			palettes: {
				accent: ({ seeds }) => seeds.accent,
				neutral: ({ seeds }) => seeds.accent.neutral(chroma, 'neutral'),
				danger: () => StylePreset.#statusPalette(options.status?.danger, PALETTES_TYPES.Basic.CRIMSON, 'danger'),
				success: () => StylePreset.#statusPalette(options.status?.success, PALETTES_TYPES.Basic.PURE_GREEN, 'success'),
				warning: () => StylePreset.#statusPalette(options.status?.warning, PALETTES_TYPES.Basic.GOLDEN, 'warning'),
			},
		});
		const chosen: TPresetAdjustmentChoice | undefined = options.adjustments;
		const adjustments = (typeof chosen === 'function' ? chosen(PRESET_ADJUSTMENTS) : { ...PRESET_ADJUSTMENTS, ...chosen }) as TPresetAdjustments<Choice>;
		this.style = new ThemeStyle({
			name: options.name,
			palettes: this.factory.build() as Record<TPresetPalette, Palette>,
			roles: StylePreset.#roles(options.tones ?? {}),
			components: options.components ?? ({} as Components),
			adjustments,
			tokens: (context) => StylePreset.#tokens(context as unknown as Omit<TPresetTokenContext<Choice>, 'color'>, options.tokens),
		});
	}

	/** The palettes of the style for another accent (its own when left out), ready for `Theme.palettes`. */
	palettes(accent?: TPaletteSeed): Record<TPresetPalette, Palette> {
		return this.factory.build(accent === undefined ? {} : { accent }) as Record<TPresetPalette, Palette>;
	}

	static #statusPalette(seed: TPaletteSeed | undefined, fallback: Palette, name: string): Palette {
		if (seed === undefined) return fallback;
		return seed instanceof Palette ? seed : new TonalPalette(seed as string, name);
	}

	static #roles(tones: Readonly<Partial<Record<TPresetRole, TRoleTone>>>): TPresetRoleRules {
		const tone = (role: TPresetRole) => StylePreset.#followContrast(tones[role] ?? PRESET_TONES[role], PRESET_CONTRAST_REACH[role] ?? 0);
		const surface = tone('surface');
		return {
			background: { palette: 'neutral', tone: tone('background') },
			surface: { palette: 'neutral', tone: surface },
			raised: { palette: 'neutral', tone: tone('raised') },
			outline: { palette: 'neutral', tone: StylePreset.#awayFrom(surface, tones.outline ?? PRESET_TONES.outline) },
			accent: { palette: 'accent', tone: tone('accent') },
			onBackground: { palette: 'neutral', tone: tone('onBackground'), on: 'background', min: 4.5 },
			onSurface: { palette: 'neutral', tone: tone('onSurface'), on: 'surface', min: 4.5 },
			muted: { palette: 'neutral', tone: tone('muted'), on: 'surface', min: 3 },
			onAccent: { palette: 'accent', tone: tone('onAccent'), on: 'accent', min: 4.5 },
			danger: { palette: 'danger', tone: tone('danger') },
			success: { palette: 'success', tone: tone('success') },
			warning: { palette: 'warning', tone: tone('warning') },
		};
	}

	static #followContrast(tone: TRoleTone, reach: number): TRoleTone {
		if (typeof tone === 'function' || reach === 0) return tone;
		return (context) => {
			const base = StylePreset.#toneAt(tone, context);
			return StylePreset.#limited(base + context.contrast * reach * (base < MIDDLE_TONE ? -1 : 1));
		};
	}

	static #awayFrom(surface: TRoleTone, tone: TRoleTone): TRoleTone {
		if (typeof tone === 'function') return tone;
		return (context) => {
			const base = StylePreset.#toneAt(tone, context);
			if (context.contrast <= 0) return base;
			const standardDistance = base - StylePreset.#toneAt(surface, { ...context, contrast: 0 });
			const distance = Math.abs(standardDistance) + context.contrast * PRESET_OUTLINE_REACH;
			const current = StylePreset.#toneAt(surface, context);
			const fitsBelow = current - distance >= 0;
			const goesBelow = standardDistance < 0 ? fitsBelow : fitsBelow && current + distance > MAXIMUM_TONE;
			return StylePreset.#limited(goesBelow ? current - distance : current + distance);
		};
	}

	static #toneAt(tone: TRoleTone, context: TRoleContext): number {
		if (typeof tone === 'function') return tone(context);
		return typeof tone === 'number' ? tone : tone[context.mode];
	}

	static #limited(tone: number): number {
		return Math.min(MAXIMUM_TONE, Math.max(0, tone));
	}

	static #tokens<Choice extends TPresetAdjustmentChoice>(
		context: Omit<TPresetTokenContext<Choice>, 'color'>,
		extra: ((context: TPresetTokenContext<Choice>) => Readonly<Record<string, string>>) | undefined
	): Record<string, string> {
		const color = (role: TPresetRole, alpha = 1) => ColorUtils.withAlpha(context.roles[role], alpha).toString();
		const { roundness, density, animated } = { ...DefinitionUtils.resolve(PRESET_ADJUSTMENTS, {}), ...context.adjustments } as { roundness: number; density: string; animated: boolean };
		return {
			bg: color('background'),
			surface: color('surface'),
			raised: color('raised'),
			outline: color('outline'),
			text: color('onSurface'),
			'text-on-background': color('onBackground'),
			muted: color('muted'),
			accent: color('accent'),
			'accent-soft': color('accent', PRESET_SIZES.SOFT_ACCENT_ALPHA),
			'on-accent': color('onAccent'),
			danger: color('danger'),
			success: color('success'),
			warning: color('warning'),
			radius: `${Math.round(PRESET_SIZES.RADIUS_PIXELS * roundness)}px`,
			gap: `${density === 'compact' ? PRESET_SIZES.COMPACT_GAP_PIXELS : PRESET_SIZES.COMFORTABLE_GAP_PIXELS}px`,
			'motion-duration': animated ? `${PRESET_SIZES.MOTION_MILLISECONDS}ms` : '0ms',
			...extra?.({ ...context, color }),
		};
	}
}

export { StylePreset };
