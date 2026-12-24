import { DefinitionUtils } from '@ts/headless/definition/utils';
import type { TAdjustmentDefinitions } from '../adjustment/types';
import { ColorUtils } from '../color/utils';
import { PaletteFactory } from '../factory/model';
import type { TPaletteSeed } from '../factory/types';
import { Palette, TonalPalette } from '../palette/model';
import { PALETTES_TYPES } from '../palette/presets';
import type { TRoleTone } from '../role/types';
import { ThemeStyle } from '../style/model';
import {
	MAXIMUM_TONE,
	MIDDLE_TONE,
	PRESET_ACCENT_LABEL,
	PRESET_ADJUSTMENTS,
	PRESET_CONTRAST_REACH,
	PRESET_SIZES,
	PRESET_SURFACE_CHROMA,
	PRESET_TONES,
} from './declarations';
import type { TPresetAdjustment, TPresetAdjustments, TPresetPalette, TPresetRole, TPresetRoleRules, TPresetTokenContext, TStylePresetOptions } from './types';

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
 * const square = new StylePreset({ name: 'square', accent: '#1a6f78', omitAdjustments: ['roundness'], tokens: () => ({ radius: '0px' }) })
 */
class StylePreset<
	const Name extends string = string,
	const Components extends Record<string, unknown> = Record<string, unknown>,
	const Extra extends TAdjustmentDefinitions = Record<never, never>,
	const Omitted extends TPresetAdjustment = never
> {
	/** The style, to give to a `Theme`. */
	readonly style: ThemeStyle<Components, Name, Record<TPresetPalette, Palette>, TPresetRoleRules, TPresetAdjustments<Extra, Omitted>, Record<string, string>>;
	/** The factory behind the palettes, with the accent as its only seed, for a UI that edits it. */
	readonly factory;

	constructor(options: TStylePresetOptions<Name, Components, Extra, Omitted>) {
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
		const omitted: readonly string[] = options.omitAdjustments ?? [];
		const standard = Object.fromEntries(Object.entries(PRESET_ADJUSTMENTS).filter(([id]) => !omitted.includes(id)));
		const adjustments = { ...standard, ...options.adjustments } as unknown as TPresetAdjustments<Extra, Omitted>;
		this.style = new ThemeStyle({
			name: options.name,
			palettes: this.factory.build() as Record<TPresetPalette, Palette>,
			roles: StylePreset.#roles(options.tones ?? {}),
			components: options.components ?? ({} as Components),
			adjustments,
			tokens: (context) => StylePreset.#tokens(context as unknown as Omit<TPresetTokenContext<Extra, Omitted>, 'color'>, options.tokens),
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
		return {
			background: { palette: 'neutral', tone: tone('background') },
			surface: { palette: 'neutral', tone: tone('surface') },
			raised: { palette: 'neutral', tone: tone('raised') },
			outline: { palette: 'neutral', tone: tone('outline') },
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
		return ({ mode, contrast }) => {
			const base = typeof tone === 'number' ? tone : tone[mode];
			const moved = base + contrast * reach * (base < MIDDLE_TONE ? -1 : 1);
			return Math.min(MAXIMUM_TONE, Math.max(0, moved));
		};
	}

	static #tokens<Extra extends TAdjustmentDefinitions, Omitted extends TPresetAdjustment>(
		context: Omit<TPresetTokenContext<Extra, Omitted>, 'color'>,
		extra: ((context: TPresetTokenContext<Extra, Omitted>) => Readonly<Record<string, string>>) | undefined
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
