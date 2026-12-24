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

/** The adjustments every preset style starts with: `roundness`, `density` and `animated`. */
type TPresetStandardAdjustments = typeof PRESET_ADJUSTMENTS;

/**
 * Which adjustments a preset offers. An object adds to the standard ones (or replaces the ones with the same id); a function receives
 * the standard ones and returns the exact list.
 */
type TPresetAdjustmentChoice = TAdjustmentDefinitions | ((standard: TPresetStandardAdjustments) => TAdjustmentDefinitions);

/** The adjustments that result from a `TPresetAdjustmentChoice`. */
type TPresetAdjustments<Choice extends TPresetAdjustmentChoice> = Choice extends (standard: TPresetStandardAdjustments) => (infer Exact extends TAdjustmentDefinitions)
	? Exact
	: Omit<TPresetStandardAdjustments, keyof Choice> & Choice;

/** What the `tokens` option of a preset receives. */
type TPresetTokenContext<Choice extends TPresetAdjustmentChoice = TAdjustmentDefinitions> = {
	/** Current mode. */
	readonly mode: TThemeMode;
	/** Current contrast setting, from -1 to 1. */
	readonly contrast: number;
	/** Color of each role. */
	readonly roles: Readonly<Record<TPresetRole, TColor>>;
	/** Value of each adjustment. */
	readonly adjustments: TAdjustmentValues<TPresetAdjustments<Choice>>;
	/** A role color as a CSS color, optionally translucent. */
	readonly color: (role: TPresetRole, alpha?: number) => string;
};

/** Options of `new StylePreset`. Only `name` and `accent` are required. */
type TStylePresetOptions<Name extends string, Components extends Record<string, unknown>, Choice extends TPresetAdjustmentChoice> = {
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
	/**
	 * What the user can adjust. An object adds to the standard adjustments (`roundness`, `density`, `animated`), replacing the ones with the
	 * same id, e.g. to translate them. A function returns the exact list: `({ density }) => ({ density })` when the corners are fixed and
	 * nothing moves, `() => ({})` for a style with nothing to adjust. The tokens of an adjustment that is not offered keep its default value.
	 */
	readonly adjustments?: Choice | ((standard: TPresetStandardAdjustments) => TAdjustmentDefinitions);
	/** Whatever the app attaches to the style (components, render functions, class names). */
	readonly components?: Components;
	/** Extra tokens. One with the name of a standard token replaces it. */
	readonly tokens?: (context: TPresetTokenContext<Choice>) => Readonly<Record<string, string>>;
};

export type { TPresetPalette, TPresetRole, TPresetRoleRules, TPresetTones, TPresetSurfaces, TPresetStandardAdjustments, TPresetAdjustmentChoice, TPresetAdjustments, TPresetTokenContext, TStylePresetOptions };
