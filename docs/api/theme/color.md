# `theme/color`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`Color`](#color) | classe | A color in a given CSS color space: parses CSS colors, converts, maps into gamut (CSS Color 4 algorithm), measures contrast, mixes and writes CSS back. |
| [`TColor`](#tcolor) | tipo | The color object `Palette.get` returns. |
| [`TColorSpaceId`](#tcolorspaceid) | tipo | Color spaces a `Color` can be in or convert to. `p3` is CSS `display-p3`. |
| [`TColorChannels`](#tcolorchannels) | tipo | The three coordinates of a color. `null` is CSS `none`, e.g. the hue of a gray. |
| [`TColorData`](#tcolordata) | tipo | A color given as plain data. |
| [`TColorInput`](#tcolorinput) | tipo | What a `Color` can be built from: a CSS color, another `Color` or plain data. |
| [`TColorStringOptions`](#tcolorstringoptions) | tipo | Options of `Color.toString`. |
| [`TColorMixOptions`](#tcolormixoptions) | tipo | Options of `Color.mix`. |
| [`TColorFormat`](#tcolorformat) | tipo | Text formats `ColorUtils.toString` can produce. |
| [`TContrastAlgorithm`](#tcontrastalgorithm) | tipo | Contrast measures `Color.contrast` knows. |
| [`TContrastMetric`](#tcontrastmetric) | tipo | How "readable one color is over another" becomes a number — bigger is more readable. `WCAG21` is `1..21`, `APCA` is `Lc` (`0..~108`); thresholds are only comparable within the same metric. A function plugs in any other. |
| [`ColorUtils`](#colorutils) | classe | Shortcuts over `Color` for what palettes need every time: turning a color into a string that is safe to use (always inside the gamut by default), changing its opacity, measuring contrast and mixing. |

---

## `Color`

classe · [src/theme/color/model.ts:11](../../../src/theme/color/model.ts#L11)

A color in a given CSS color space: parses CSS colors, converts, maps into gamut (CSS Color 4 algorithm),
measures contrast, mixes and writes CSS back.

```ts
class Color
```

### Construtor

#### `constructor(input: TColorInput)`

From a CSS color (`#336699`, `oklch(0.7 0.1 150)`, `tomato`...), another color or `{ space, coords, alpha }`.

#### `constructor(space: TColorSpaceId, coords: Readonly<TColorChannels>, alpha?: number)`

From coordinates in a given space.

#### `constructor(input: TColorInput, coords?: Readonly<TColorChannels>, alpha?: number)`

### Propriedades

#### `readonly space: TColorSpaceId`

Space the coordinates belong to.

#### `coords: TColorChannels`

Coordinates in `space`.

#### `alpha: number`

Opacity `0..1`.

#### `get luminance(): number`

Relative luminance (CIE Y).

### Métodos

#### `clone(): Color`

Independent copy.

#### `to(space: TColorSpaceId): Color`

The same color in another space.

#### `inGamut(space: TColorSpaceId = this.space): boolean`

Whether the color can be shown in the gamut of `space` (its own by default).

#### `toGamut(space: TColorSpaceId = this.space): Color`

A copy that fits the gamut of `space` (its own by default), lowering chroma instead of clipping channels.

#### `contrast(background: Color, algorithm: TContrastAlgorithm = 'WCAG21'): number`

Contrast of this color, as text, over `background`. `WCAG21` is `1..21` and symmetric; `APCA` is the signed
`Lc` value, positive for dark text on a light background.

#### `mix(other: Color, amount = 0.5, { space = 'oklch' }: TColorMixOptions = {}): Color`

Interpolation towards `other` (`amount` `0..1`), the shorter way around the hue circle.

#### `toString(options?: TColorStringOptions): string`

CSS text in the color's own space, or `#rrggbb` with `{ format: 'hex' }`; always inside the gamut.

---

## `TColor`

tipo · [src/theme/color/types.ts:4](../../../src/theme/color/types.ts#L4)

The color object `Palette.get` returns.

```ts
type TColor = Color
```

---

## `TColorSpaceId`

tipo · [src/theme/color/types.ts:7](../../../src/theme/color/types.ts#L7)

Color spaces a `Color` can be in or convert to. `p3` is CSS `display-p3`.

```ts
type TColorSpaceId = 'srgb' | 'srgb-linear' | 'p3' | 'p3-linear' | 'hsl' | 'hsv' | 'hwb' | 'lab' | 'lch' | 'oklab' | 'oklch' | 'xyz-d65' | 'xyz-d50'
```

---

## `TColorChannels`

tipo · [src/theme/color/types.ts:10](../../../src/theme/color/types.ts#L10)

The three coordinates of a color. `null` is CSS `none`, e.g. the hue of a gray.

```ts
type TColorChannels = [number | null, number | null, number | null]
```

---

## `TColorData`

tipo · [src/theme/color/types.ts:13](../../../src/theme/color/types.ts#L13)

A color given as plain data.

```ts
type TColorData = { … }
```

### Propriedades

#### `readonly space: TColorSpaceId`

Space the coordinates belong to.

#### `readonly coords: Readonly<TColorChannels>`

Coordinates in that space.

#### `readonly alpha?: number`

Opacity `0..1`, `1` by default.

---

## `TColorInput`

tipo · [src/theme/color/types.ts:23](../../../src/theme/color/types.ts#L23)

What a `Color` can be built from: a CSS color, another `Color` or plain data.

```ts
type TColorInput = string | Color | TColorData
```

---

## `TColorStringOptions`

tipo · [src/theme/color/types.ts:26](../../../src/theme/color/types.ts#L26)

Options of `Color.toString`.

```ts
type TColorStringOptions = { … }
```

### Propriedades

#### `readonly format?: 'hex'`

`hex` for `#rrggbb`; otherwise the CSS function of the color's own space.

#### `readonly precision?: number`

Significant digits, `5` by default.

---

## `TColorMixOptions`

tipo · [src/theme/color/types.ts:34](../../../src/theme/color/types.ts#L34)

Options of `Color.mix`.

```ts
type TColorMixOptions = { … }
```

### Propriedades

#### `readonly space?: TColorSpaceId`

Space the interpolation happens in, `oklch` by default.

---

## `TColorFormat`

tipo · [src/theme/color/types.ts:40](../../../src/theme/color/types.ts#L40)

Text formats `ColorUtils.toString` can produce.

```ts
type TColorFormat = 'hex' | 'rgb' | 'hsl' | 'oklch' | 'p3'
```

---

## `TContrastAlgorithm`

tipo · [src/theme/color/types.ts:43](../../../src/theme/color/types.ts#L43)

Contrast measures `Color.contrast` knows.

```ts
type TContrastAlgorithm = 'WCAG21' | 'APCA'
```

---

## `TContrastMetric`

tipo · [src/theme/color/types.ts:49](../../../src/theme/color/types.ts#L49)

How "readable one color is over another" becomes a number — bigger is more readable. `WCAG21` is `1..21`,
`APCA` is `Lc` (`0..~108`); thresholds are only comparable within the same metric. A function plugs in any other.

```ts
type TContrastMetric = TContrastAlgorithm | ((foreground: TColor, background: TColor) => number)
```

---

## `ColorUtils`

classe · [src/theme/color/utils.ts:7](../../../src/theme/color/utils.ts#L7)

Shortcuts over `Color` for what palettes need every time: turning a color into a string that is safe to use
(always inside the gamut by default), changing its opacity, measuring contrast and mixing.

```ts
class ColorUtils
```

### Estáticos

#### `static toHex(color: TColor, alpha = 1): string`

`#rrggbb`, or `#rrggbbaa` when `alpha < 1`. Out-of-gamut colors are gamut-mapped, not clipped.

#### `static toString(color: TColor, format: TColorFormat = 'rgb'): string`

Same color as a CSS-style string in the given format (default `rgb`).

#### `static withAlpha(color: TColor, alpha: number): TColor`

Copy of `color` with the given alpha (`0..1`).

#### `static contrast(foreground: TColor, background: TColor, metric: TContrastMetric = 'WCAG21'): number`

Contrast of `foreground` over `background` by `metric` (default WCAG 2.1, `1..21`). APCA is polarity-aware, so order matters there; its sign is dropped.

#### `static mix(from: TColor, to: TColor, amount = 0.5, space: TColorSpaceId = 'oklch'): TColor`

Interpolation between two colors (`amount` `0..1`) in a perceptual space.
