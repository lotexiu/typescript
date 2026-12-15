# `series`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`Series`](#series) | classe | The last samples of a measurement (frame time, memory, a counter), oldest first, in a ring: pushing past the capacity drops the oldest. Reading `values()` or `summary()` inside a computed or a component follows every push. |
| [`TSeriesSummary`](#tseriessummary) | tipo | Numbers that describe a series of samples. |
| [`TSeriesBucket`](#tseriesbucket) | tipo | The smallest and largest sample of a stretch of a series: drawing both keeps spikes visible when there are more samples than pixels. |
| [`SeriesUtils`](#seriesutils) | classe | Statistics and reduction of lists of samples, for monitors and charts. |

---

## `Series`

classe · [src/series/model.ts:15](../../src/series/model.ts#L15)

The last samples of a measurement (frame time, memory, a counter), oldest first, in a ring: pushing past the capacity drops the oldest.
Reading `values()` or `summary()` inside a computed or a component follows every push.

```ts
class Series
```

**Exemplo**

```ts
const frameTime = new Series(120)
frameTime.push(16.6)
frameTime.summary().p95
```

### Construtor

#### `constructor(capacity: number = DEFAULT_SERIES_CAPACITY)`

### Propriedades

#### `readonly capacity: number`

Most samples kept.

#### `readonly values: Computed<readonly number[]>`

The samples, oldest first. A new array on every change.

#### `readonly summary: Computed<TSeriesSummary>`

Statistics of the samples.

#### `readonly latest: Computed<number | undefined>`

The newest sample, `undefined` while empty.

### Métodos

#### `push(value: number): void`

Adds a sample, dropping the oldest when full.

#### `clear(): void`

Drops every sample.

---

## `TSeriesSummary`

tipo · [src/series/types.ts:2](../../src/series/types.ts#L2)

Numbers that describe a series of samples.

```ts
type TSeriesSummary = { … }
```

### Propriedades

#### `readonly count: number`

How many samples.

#### `readonly minimum: number`

Smallest.

#### `readonly maximum: number`

Largest.

#### `readonly mean: number`

Arithmetic mean.

#### `readonly median: number`

Middle value.

#### `readonly p95: number`

95th percentile.

#### `readonly p99: number`

99th percentile.

---

## `TSeriesBucket`

tipo · [src/series/types.ts:20](../../src/series/types.ts#L20)

The smallest and largest sample of a stretch of a series: drawing both keeps spikes visible when there are more samples than pixels.

```ts
type TSeriesBucket = { … }
```

### Propriedades

#### `readonly minimum: number`

Smallest sample of the stretch.

#### `readonly maximum: number`

Largest sample of the stretch.

---

## `SeriesUtils`

classe · [src/series/utils.ts:5](../../src/series/utils.ts#L5)

Statistics and reduction of lists of samples, for monitors and charts.

```ts
class SeriesUtils
```

### Estáticos

#### `static percentile(sorted: ArrayLike<number>, fraction: number): number`

The value below which a fraction of the samples fall (linear interpolation); the samples must be sorted ascending.

#### `static summary(values: readonly number[]): TSeriesSummary`

Count, extremes, mean, median and the 95th and 99th percentiles; `NaN` fields for an empty list.

#### `static downsample(values: readonly number[], buckets: number): TSeriesBucket[]`

Reduces the samples to at most `buckets` stretches, keeping the smallest and largest of each.

#### `static movingAverage(values: readonly number[], window: number): number[]`

Each sample averaged with the `window - 1` before it.
