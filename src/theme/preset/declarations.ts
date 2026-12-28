import type { TPresetRole } from './types';

/** @internal Tone of each role in each mode, before contrast. */
const PRESET_TONES = {
	background: { dark: 8, light: 94 },
	surface: { dark: 16, light: 99 },
	raised: { dark: 24, light: 100 },
	outline: { dark: 34, light: 80 },
	accent: { dark: 72, light: 46 },
	onBackground: { dark: 96, light: 12 },
	onSurface: { dark: 94, light: 14 },
	muted: { dark: 70, light: 40 },
	onAccent: { dark: 8, light: 100 },
	danger: { dark: 62, light: 48 },
	success: { dark: 62, light: 36 },
	warning: { dark: 70, light: 42 },
} as const satisfies Readonly<Record<TPresetRole, { readonly dark: number; readonly light: number }>>;

/** @internal How many tone steps the full contrast setting moves each role away from the middle. Roles left out never move. */
const PRESET_CONTRAST_REACH: Readonly<Partial<Record<TPresetRole, number>>> = {
	background: 10,
	surface: 10,
	raised: 10,
	accent: 6,
	onBackground: 24,
	onSurface: 24,
	muted: 18,
};

/** @internal How many tone steps the full contrast setting adds between the outline and the surface. */
const PRESET_OUTLINE_REACH = 30;

/** @internal */
const PRESET_ADJUSTMENTS = {
	roundness: { kind: 'range', label: 'Roundness', default: 1, min: 0, max: 2, step: 0.25 },
	density: {
		kind: 'choice',
		label: 'Density',
		default: 'comfortable',
		options: ['compact', 'comfortable'],
		optionLabels: { compact: 'Compact', comfortable: 'Comfortable' },
		control: 'radio',
	},
	animated: { kind: 'toggle', label: 'Animations', default: true },
} as const;

/** @internal */
const PRESET_SIZES = {
	RADIUS_PIXELS: 8,
	COMPACT_GAP_PIXELS: 8,
	COMFORTABLE_GAP_PIXELS: 14,
	MOTION_MILLISECONDS: 180,
	SOFT_ACCENT_ALPHA: 0.16,
} as const;

/** @internal Chroma of the neutral palette for each named kind of surface. */
const PRESET_SURFACE_CHROMA = { tinted: 0.03, neutral: 0 } as const;

/** @internal */
const PRESET_ACCENT_LABEL = 'Accent color';

/** @internal */
const MIDDLE_TONE = 50;

/** @internal */
const MAXIMUM_TONE = 100;

export { PRESET_TONES, PRESET_CONTRAST_REACH, PRESET_OUTLINE_REACH, PRESET_ADJUSTMENTS, PRESET_SIZES, PRESET_SURFACE_CHROMA, PRESET_ACCENT_LABEL, MIDDLE_TONE, MAXIMUM_TONE };
