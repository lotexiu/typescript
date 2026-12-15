# `theme/extraction`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`TExtractedColor`](#textractedcolor) | tipo | One color found in an image. |
| [`TColorExtractionOptions`](#tcolorextractionoptions) | tipo | Options of `ColorExtractionUtils.extract`. |
| [`TAccentOptions`](#taccentoptions) | tipo | Options of `ColorExtractionUtils.pickAccent`. |
| [`ColorExtractionUtils`](#colorextractionutils) | classe | Finds the main colors of an image from its pixels, with no DOM: hand it the `data` of an `ImageData` (or any RGBA bytes). Colors are grouped in OKLab, so groups follow what the eye separates, and each group's color is the average of its pixels. |

---

## `TExtractedColor`

tipo · [src/theme/extraction/types.ts:2](../../../src/theme/extraction/types.ts#L2)

One color found in an image.

```ts
type TExtractedColor = { … }
```

### Propriedades

#### `readonly red: number`

Red, `0..255`.

#### `readonly green: number`

Green, `0..255`.

#### `readonly blue: number`

Blue, `0..255`.

#### `readonly hex: string`

`#rrggbb`.

#### `readonly share: number`

Fraction of the sampled pixels that fall in this color, `0..1`. The shares of one extraction add up to 1.

#### `readonly lightness: number`

Perceived lightness (OKLab L), `0` black to `1` white.

#### `readonly chroma: number`

Colorfulness (OKLab chroma): about `0` for grays and up to about `0.35` for vivid colors.

---

## `TColorExtractionOptions`

tipo · [src/theme/extraction/types.ts:20](../../../src/theme/extraction/types.ts#L20)

Options of `ColorExtractionUtils.extract`.

```ts
type TColorExtractionOptions = { … }
```

### Propriedades

#### `readonly count?: number`

How many colors to return at most. Default `6`.

#### `readonly alphaMinimum?: number`

Pixels with an alpha below this (`0..255`) are ignored. Default `128`.

#### `readonly maximumSamples?: number`

Pixels read at most; larger images are read with a regular step. Default `6000`.

---

## `TAccentOptions`

tipo · [src/theme/extraction/types.ts:30](../../../src/theme/extraction/types.ts#L30)

Options of `ColorExtractionUtils.pickAccent`.

```ts
type TAccentOptions = { … }
```

### Propriedades

#### `readonly minimumLightness?: number`

Darkest lightness accepted for an accent, `0..1`. Default `0.35`.

#### `readonly maximumLightness?: number`

Lightest lightness accepted for an accent, `0..1`. Default `0.85`.

#### `readonly minimumChroma?: number`

Least chroma that still counts as "colorful". Default `0.04`.

---

## `ColorExtractionUtils`

classe · [src/theme/extraction/utils.ts:28](../../../src/theme/extraction/utils.ts#L28)

Finds the main colors of an image from its pixels, with no DOM: hand it the `data` of an `ImageData` (or any RGBA bytes).
Colors are grouped in OKLab, so groups follow what the eye separates, and each group's color is the average of its pixels.

```ts
class ColorExtractionUtils
```

**Exemplo**

```ts
const colors = ColorExtractionUtils.extract(imageData.data, { count: 5 })
const accent = ColorExtractionUtils.pickAccent(colors)
```

### Estáticos

#### `static extract(pixels: ArrayLike<number>, options: TColorExtractionOptions = {}): TExtractedColor[]`

The `count` main colors of RGBA `pixels`, most common first. Empty when no pixel is opaque enough.

#### `static pickAccent(colors: readonly TExtractedColor[], options: TAccentOptions = {}): TExtractedColor | undefined`

The color best suited as an accent: colorful, neither too dark nor too light, and present enough in the image. Falls back to the
most colorful one, then to the most common. `undefined` for an empty list.

#### `static averageLightness(colors: readonly TExtractedColor[]): number`

Average lightness of the colors weighted by their share, `0` black to `1` white. `NaN` for an empty list.
