# `geometry/sketch`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`TSketchOptions`](#tsketchoptions) | tipo | How hand-drawn a sketch path looks. |
| [`SketchUtils`](#sketchutils) | classe | SVG paths that look drawn by hand: lines that wobble and run a little past the corners. Deterministic for a seed, so a few seeds give a few drawings of the same shape; showing them in turns makes the "line boil" of hand-drawn animation. |

---

## `TSketchOptions`

tipo · [src/geometry/sketch/types.ts:2](../../../src/geometry/sketch/types.ts#L2)

How hand-drawn a sketch path looks.

```ts
type TSketchOptions = { … }
```

### Propriedades

#### `readonly jitter?: number`

Farthest a point strays from the straight line, in path units. Default `1.6`.

#### `readonly segmentLength?: number`

Distance between the points that wobble: smaller is shakier. Default `40`.

#### `readonly overshoot?: number`

How far a stroke may run past a corner, like a pen that did not stop in time. Default `3`.

#### `readonly seed?: number | string`

Same seed, same drawing. Default `1`.

---

## `SketchUtils`

classe · [src/geometry/sketch/utils.ts:14](../../../src/geometry/sketch/utils.ts#L14)

SVG paths that look drawn by hand: lines that wobble and run a little past the corners. Deterministic for a seed, so a few
seeds give a few drawings of the same shape; showing them in turns makes the "line boil" of hand-drawn animation.

```ts
class SketchUtils
```

**Exemplo**

```ts
const frames = SketchUtils.variants(3, { seed: 7 }, (options) => SketchUtils.rectangle({ x: 4, y: 4, width: 200, height: 120 }, options))
```

### Estáticos

#### `static line(from: TPoint, to: TPoint, options: TSketchOptions = {}): string`

A wobbly open stroke from `from` to `to`.

#### `static rectangle(rectangle: TRect, options: TSketchOptions = {}): string`

The four sides of `rectangle`, each drawn as its own stroke.

#### `static shape(rectangle: TRect, options: TSketchOptions = {}): string`

A closed wobbly shape over `rectangle`, to fill behind the strokes (or to look like torn paper).

#### `static variants(count: number, options: TSketchOptions, draw: (options: TSketchOptions) => string): string[]`

`count` drawings of the same thing: `draw` is called with the options and a different seed each time.
