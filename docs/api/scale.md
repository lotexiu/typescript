# `scale`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`LinearScale`](#linearscale) | classe | Maps numbers from a domain (data) to a range (pixels) in a straight line, and back — the scale behind a chart axis. A reversed range (`[height, 0]`) puts large values at the top of an SVG. |
| [`LogScale`](#logscale) | classe | Like `LinearScale`, but equal ratios of the value take equal space: 100 → 1000 is as long as 1000 → 10000. The scale behind frequency axes and anything that spans several orders of magnitude. The domain must be positive. |
| [`TInterval`](#tinterval) | tipo | Two numbers: the start and the end of an interval. |
| [`TLinearScaleOptions`](#tlinearscaleoptions) | tipo | Options of a `LinearScale`. |
| [`ScaleUtils`](#scaleutils) | classe | Round numbers for chart axes. |

---

## `LinearScale`

classe · [src/scale/model.ts:13](../../src/scale/model.ts#L13)

Maps numbers from a domain (data) to a range (pixels) in a straight line, and back — the scale behind a chart axis.
A reversed range (`[height, 0]`) puts large values at the top of an SVG.

```ts
class LinearScale
```

**Exemplo**

```ts
const y = new LinearScale([0, 100], [200, 0])
y.map(25) // 150
y.invert(150) // 25
```

### Construtor

#### `constructor(domain: TInterval, range: TInterval, options: TLinearScaleOptions = {})`

### Estáticos

#### `static nice(domain: TInterval, range: TInterval, count?: number, options?: TLinearScaleOptions): LinearScale`

A scale whose domain is widened to round ends.

### Propriedades

#### `readonly domain: TInterval`

Data interval.

#### `readonly range: TInterval`

Pixel interval.

### Métodos

#### `map(value: number): number`

The pixel for a value.

#### `invert(position: number): number`

The value for a pixel.

#### `ticks(count?: number): number[]`

Round values inside the domain.

---

## `LogScale`

classe · [src/scale/model.ts:63](../../src/scale/model.ts#L63)

Like `LinearScale`, but equal ratios of the value take equal space: 100 → 1000 is as long as 1000 → 10000. The scale behind
frequency axes and anything that spans several orders of magnitude. The domain must be positive.

```ts
class LogScale
```

**Exemplo**

```ts
const frequencyAxis = new LogScale([20, 20000], [0, 300])
frequencyAxis.map(200) // 100
frequencyAxis.invert(200) // 2000
```

### Construtor

#### `constructor(domain: TInterval, range: TInterval, options: TLinearScaleOptions = {})`

### Propriedades

#### `readonly domain: TInterval`

Data interval, both ends above zero.

#### `readonly range: TInterval`

Pixel interval.

### Métodos

#### `map(value: number): number`

The pixel for a value.

#### `invert(position: number): number`

The value for a pixel.

#### `ticks(multiples: readonly number[] = LOG_TICK_MULTIPLES): number[]`

Round values inside the domain: `multiples` of each power of ten.

---

## `TInterval`

tipo · [src/scale/types.ts:2](../../src/scale/types.ts#L2)

Two numbers: the start and the end of an interval.

```ts
type TInterval = readonly [start: number, end: number]
```

---

## `TLinearScaleOptions`

tipo · [src/scale/types.ts:5](../../src/scale/types.ts#L5)

Options of a `LinearScale`.

```ts
type TLinearScaleOptions = { … }
```

### Propriedades

#### `readonly clamp?: boolean`

Keep results inside the range. Default `false`.

---

## `ScaleUtils`

classe · [src/scale/utils.ts:5](../../src/scale/utils.ts#L5)

Round numbers for chart axes.

```ts
class ScaleUtils
```

### Estáticos

#### `static step(min: number, max: number, count: number = DEFAULT_TICK_COUNT): number`

The step between ticks: a power of ten times 1, 2 or 5, close to `(max - min) / count`.

#### `static ticks(min: number, max: number, count: number = DEFAULT_TICK_COUNT): number[]`

Round values inside `[min, max]`, about `count` of them.

#### `static nice(min: number, max: number, count: number = DEFAULT_TICK_COUNT): TInterval`

The interval widened to round ends, so an axis starts and ends on a tick.
