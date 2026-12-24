# `theme/preset`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`StylePreset`](#stylepreset) | classe | A complete `ThemeStyle` from a name and a color: roles with required contrast, roundness, density and animation adjustments, and design tokens ready to become CSS variables (`bg`, `surface`, `raised`, `outline`, `text`, `text-on-background`, `muted`, `accent`, `accent-soft`, `on-accent`, `danger`, `success`, `warning`, `radius`, `gap`, `motion-duration`). Change only what differs through the options; write a `ThemeStyle` by hand when the style needs other roles or palettes. |
| [`TPresetPalette`](#tpresetpalette) | tipo | Palettes every preset style has. |
| [`TPresetRole`](#tpresetrole) | tipo | Color roles every preset style has. |
| [`TPresetRoleRules`](#tpresetrolerules) | tipo | Role rules of a preset style. |
| [`TPresetTones`](#tpresettones) | tipo | Tones to change. A number or a `{ dark, light }` pair still follows the contrast setting; a function replaces the rule entirely. |
| [`TPresetSurfaces`](#tpresetsurfaces) | tipo | How colored the surfaces are: `tinted` (a hint of the accent), `neutral` (pure gray) or an OKLCH chroma. |
| [`TPresetAdjustment`](#tpresetadjustment) | tipo | Id of a standard adjustment. |
| [`TPresetAdjustments`](#tpresetadjustments) | tipo | Adjustments of a preset style: the standard ones that were not left out plus, or replaced by, the ones given. |
| [`TPresetTokenContext`](#tpresettokencontext) | tipo | What the `tokens` option of a preset receives. |
| [`TStylePresetOptions`](#tstylepresetoptions) | tipo | Options of `new StylePreset`. Only `name` and `accent` are required. |

---

## `StylePreset`

classe · [src/theme/preset/model.ts:34](../../../src/theme/preset/model.ts#L34)

A complete `ThemeStyle` from a name and a color: roles with required contrast, roundness, density and animation adjustments, and
design tokens ready to become CSS variables (`bg`, `surface`, `raised`, `outline`, `text`, `text-on-background`, `muted`,
`accent`, `accent-soft`, `on-accent`, `danger`, `success`, `warning`, `radius`, `gap`, `motion-duration`). Change only what
differs through the options; write a `ThemeStyle` by hand when the style needs other roles or palettes.

```ts
class StylePreset<
	const Name extends string = string,
	const Components extends Record<string, unknown> = Record<string, unknown>,
	const Extra extends TAdjustmentDefinitions = Record<never, never>,
	const Omitted extends TPresetAdjustment = never
>
```

Estende `string`.

**Exemplo**

```ts
const lavender = new StylePreset({ name: 'lavender', accent: PALETTES_TYPES.Light.LAVENDER })
const theme = new Theme({ style: lavender.style, mode: 'dark' })
theme.palettes.set(lavender.palettes('#e8590c'))
```

**Exemplo**

```ts
const square = new StylePreset({ name: 'square', accent: '#1a6f78', omitAdjustments: ['roundness'], tokens: () => ({ radius: '0px' }) })
```

### Construtor

#### `constructor(options: TStylePresetOptions<Name, Components, Extra, Omitted>)`

### Propriedades

#### `readonly style: ThemeStyle<Components, Name, Record<TPresetPalette, Palette>, TPresetRoleRules, TPresetAdjustments<Extra, Omitted>, Record<string, string>>`

The style, to give to a `Theme`.

#### `readonly factory`

The factory behind the palettes, with the accent as its only seed, for a UI that edits it.

### Métodos

#### `palettes(accent?: TPaletteSeed): Record<TPresetPalette, Palette>`

The palettes of the style for another accent (its own when left out), ready for `Theme.palettes`.

---

## `TPresetPalette`

tipo · [src/theme/preset/types.ts:9](../../../src/theme/preset/types.ts#L9)

Palettes every preset style has.

```ts
type TPresetPalette = 'accent' | 'neutral' | 'danger' | 'success' | 'warning'
```

---

## `TPresetRole`

tipo · [src/theme/preset/types.ts:12](../../../src/theme/preset/types.ts#L12)

Color roles every preset style has.

```ts
type TPresetRole = 'background' | 'surface' | 'raised' | 'outline' | 'accent' | 'onBackground' | 'onSurface' | 'muted' | 'onAccent' | 'danger' | 'success' | 'warning'
```

---

## `TPresetRoleRules`

tipo · [src/theme/preset/types.ts:15](../../../src/theme/preset/types.ts#L15)

Role rules of a preset style.

```ts
type TPresetRoleRules = { … }
```

---

## `TPresetTones`

tipo · [src/theme/preset/types.ts:18](../../../src/theme/preset/types.ts#L18)

Tones to change. A number or a `{ dark, light }` pair still follows the contrast setting; a function replaces the rule entirely.

```ts
type TPresetTones = Readonly<Partial<Record<TPresetRole, TRoleTone>>>
```

---

## `TPresetSurfaces`

tipo · [src/theme/preset/types.ts:21](../../../src/theme/preset/types.ts#L21)

How colored the surfaces are: `tinted` (a hint of the accent), `neutral` (pure gray) or an OKLCH chroma.

```ts
type TPresetSurfaces = 'tinted' | 'neutral' | number
```

---

## `TPresetAdjustment`

tipo · [src/theme/preset/types.ts:24](../../../src/theme/preset/types.ts#L24)

Id of a standard adjustment.

```ts
type TPresetAdjustment = keyof typeof PRESET_ADJUSTMENTS
```

---

## `TPresetAdjustments`

tipo · [src/theme/preset/types.ts:27](../../../src/theme/preset/types.ts#L27)

Adjustments of a preset style: the standard ones that were not left out plus, or replaced by, the ones given.

```ts
type TPresetAdjustments<Extra extends TAdjustmentDefinitions, Omitted extends TPresetAdjustment = never> = Omit<typeof PRESET_ADJUSTMENTS, keyof Extra | Omitted> & Extra
```

Estende [`TAdjustmentDefinitions`](adjustment.md#tadjustmentdefinitions) — os membros herdados estão documentados lá.

---

## `TPresetTokenContext`

tipo · [src/theme/preset/types.ts:30](../../../src/theme/preset/types.ts#L30)

What the `tokens` option of a preset receives.

```ts
type TPresetTokenContext<Extra extends TAdjustmentDefinitions = TAdjustmentDefinitions, Omitted extends TPresetAdjustment = never> = { … }
```

Estende [`TAdjustmentDefinitions`](adjustment.md#tadjustmentdefinitions) — os membros herdados estão documentados lá.

### Propriedades

#### `readonly mode: TThemeMode`

Current mode.

#### `readonly contrast: number`

Current contrast setting, from -1 to 1.

#### `readonly roles: Readonly<Record<TPresetRole, TColor>>`

Color of each role.

#### `readonly adjustments: TAdjustmentValues<TPresetAdjustments<Extra, Omitted>>`

Value of each adjustment.

#### `readonly color: (role: TPresetRole, alpha?: number) => string`

A role color as a CSS color, optionally translucent.

---

## `TStylePresetOptions`

tipo · [src/theme/preset/types.ts:44](../../../src/theme/preset/types.ts#L44)

Options of `new StylePreset`. Only `name` and `accent` are required.

```ts
type TStylePresetOptions<Name extends string, Components extends Record<string, unknown>, Extra extends TAdjustmentDefinitions, Omitted extends TPresetAdjustment = never> = { … }
```

Estende `string`.

### Propriedades

#### `readonly name: Name`

Name of the style.

#### `readonly accent: TPaletteSeed`

Color or ready palette the whole style derives from, e.g. one of `PALETTES_TYPES`.

#### `readonly accentLabel?: string`

Label of the accent for a UI that edits it. Default `'Accent color'`.

#### `readonly surfaces?: TPresetSurfaces`

Default `'tinted'`.

#### `readonly tones?: TPresetTones`

Tones to change; the others keep the preset's.

#### `readonly status?: Readonly<Partial<Record<'danger' | 'success' | 'warning', TPaletteSeed>>>`

Palettes of the status roles, when the standard red, green and gold do not fit.

#### `readonly adjustments?: Extra`

Extra adjustments. One with the id of a standard adjustment (`roundness`, `density`, `animated`) replaces it, e.g. to translate it.

#### `readonly omitAdjustments?: readonly Omitted[]`

Standard adjustments the style does not offer, e.g. `['roundness']` when its corners are fixed. Their tokens keep the default value.

#### `readonly components?: Components`

Whatever the app attaches to the style (components, render functions, class names).

#### `readonly tokens?: (context: TPresetTokenContext<Extra, Omitted>) => Readonly<Record<string, string>>`

Extra tokens. One with the name of a standard token replaces it.
