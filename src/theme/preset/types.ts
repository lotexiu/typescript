import type { TAdjustmentDefinitions, TAdjustmentValues } from '../adjustment/types';
import type { TColor } from '../color/types';
import type { TPaletteSeed } from '../factory/types';
import type { TRoleRule, TRoleTone } from '../role/types';
import type { TThemeMode } from '../types';
import type { PRESET_ADJUSTMENTS } from './declarations';

/** Palettes every preset style has. */
type TPresetPalette = 'accent' | 'neutral' | 'danger' | 'success' | 'warning';

/** Color roles every preset style has. */
type TPresetRole = 'background' | 'surface' | 'raised' | 'outline' | 'accent' | 'onBackground' | 'onSurface' | 'muted' | 'onAccent' | 'danger' | 'success' | 'warning';

/** Role rules of a preset style. */
type TPresetRoleRules = { readonly [Role in TPresetRole]: TRoleRule<TPresetPalette, TPresetRole> };

/** Tones to change. A number or a `{ dark, light }` pair still follows the contrast setting; a function replaces the rule entirely. */
type TPresetTones = Readonly<Partial<Record<TPresetRole, TRoleTone>>>;

/** How colored the surfaces are: `tinted` (a hint of the accent), `neutral` (pure gray) or an OKLCH chroma. */
type TPresetSurfaces = 'tinted' | 'neutral' | number;

/** Id of a standard adjustment. */
type TPresetAdjustment = keyof typeof PRESET_ADJUSTMENTS;

/** Adjustments of a preset style: the standard ones that were not left out plus, or replaced by, the ones given. */
type TPresetAdjustments<Extra extends TAdjustmentDefinitions, Omitted extends TPresetAdjustment = never> = Omit<typeof PRESET_ADJUSTMENTS, keyof Extra | Omitted> & Extra;

/** What the `tokens` option of a preset receives. */
type TPresetTokenContext<Extra extends TAdjustmentDefinitions = TAdjustmentDefinitions, Omitted extends TPresetAdjustment = never> = {
	/** Current mode. */
	readonly mode: TThemeMode;
	/** Current contrast setting, from -1 to 1. */
	readonly contrast: number;
	/** Color of each role. */
	readonly roles: Readonly<Record<TPresetRole, TColor>>;
	/** Value of each adjustment. */
	readonly adjustments: TAdjustmentValues<TPresetAdjustments<Extra, Omitted>>;
	/** A role color as a CSS color, optionally translucent. */
	readonly color: (role: TPresetRole, alpha?: number) => string;
};

/** Options of `new StylePreset`. Only `name` and `accent` are required. */
type TStylePresetOptions<Name extends string, Components extends Record<string, unknown>, Extra extends TAdjustmentDefinitions, Omitted extends TPresetAdjustment = never> = {
	/** Name of the style. */
	readonly name: Name;
	/** Color or ready palette the whole style derives from, e.g. one of `PALETTES_TYPES`. */
	readonly accent: TPaletteSeed;
	/** Label of the accent for a UI that edits it. Default `'Accent color'`. */
	readonly accentLabel?: string;
	/** Default `'tinted'`. */
	readonly surfaces?: TPresetSurfaces;
	/** Tones to change; the others keep the preset's. */
	readonly tones?: TPresetTones;
	/** Palettes of the status roles, when the standard red, green and gold do not fit. */
	readonly status?: Readonly<Partial<Record<'danger' | 'success' | 'warning', TPaletteSeed>>>;
	/** Extra adjustments. One with the id of a standard adjustment (`roundness`, `density`, `animated`) replaces it, e.g. to translate it. */
	readonly adjustments?: Extra;
	/** Standard adjustments the style does not offer, e.g. `['roundness']` when its corners are fixed. Their tokens keep the default value. */
	readonly omitAdjustments?: readonly Omitted[];
	/** Whatever the app attaches to the style (components, render functions, class names). */
	readonly components?: Components;
	/** Extra tokens. One with the name of a standard token replaces it. */
	readonly tokens?: (context: TPresetTokenContext<Extra, Omitted>) => Readonly<Record<string, string>>;
};

export type { TPresetPalette, TPresetRole, TPresetRoleRules, TPresetTones, TPresetSurfaces, TPresetAdjustment, TPresetAdjustments, TPresetTokenContext, TStylePresetOptions };
