# `motion/load-governor`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`LoadGovernor`](#loadgovernor) | classe | Trades quality for smoothness by measuring: feed it the frame rate (or any "higher is better" rate) at a steady interval and draw according to `level`. It goes down one level after repeated drops and carefully back up once the rate holds; a raise that makes the rate drop again makes it wait longer before the next try, so it does not flicker between two levels. Rates are compared with the best recent one, so it needs no target and works on 60, 120 or 144 Hz screens. |
| [`TLoadGovernorOptions`](#tloadgovernoroptions) | tipo | Options of `LoadGovernor`. |

---

## `LoadGovernor`

classe · [src/motion/load-governor/model.ts:17](../../../src/motion/load-governor/model.ts#L17)

Trades quality for smoothness by measuring: feed it the frame rate (or any "higher is better" rate) at a steady interval and draw
according to `level`. It goes down one level after repeated drops and carefully back up once the rate holds; a raise that makes the rate
drop again makes it wait longer before the next try, so it does not flicker between two levels. Rates are compared with the best recent
one, so it needs no target and works on 60, 120 or 144 Hz screens.

```ts
class LoadGovernor
```

**Exemplo**

```ts
const governor = new LoadGovernor({ maximum: 3 })
setInterval(() => governor.sample(framesInTheLastHalfSecond * 2), 500)
const particles = computed(() => [50, 200, 800, 2000][governor.level()])
```

### Construtor

#### `constructor(options: TLoadGovernorOptions)`

### Propriedades

#### `readonly maximum: number`

Highest level.

#### `readonly level: Computed<number>`

Current level, from `0` (lightest) to `maximum`.

### Métodos

#### `sample(rate: number): void`

Records one measured rate.

#### `reset(): void`

Goes back to `maximum` and forgets every sample, e.g. after the page was hidden.

---

## `TLoadGovernorOptions`

tipo · [src/motion/load-governor/types.ts:2](../../../src/motion/load-governor/types.ts#L2)

Options of `LoadGovernor`.

```ts
type TLoadGovernorOptions = { … }
```

### Propriedades

#### `readonly maximum: number`

Highest level, where it starts. `1` is an on/off relief; more levels give finer steps.

#### `readonly dropRatio?: number`

Fraction of the best recent rate below which a sample counts as a drop. Default `0.7`.

#### `readonly recoverRatio?: number`

Fraction of the best recent rate above which a sample counts as recovered. Default `0.92`.

#### `readonly dropsToLower?: number`

Drops in a row before going one level down. Default `2`.

#### `readonly samplesToRaise?: number`

Recovered samples in a row before trying one level up; doubles each time going up made the rate drop again. Default `8`.

#### `readonly minimumPeak?: number`

Rates whose best is below this are ignored: the machine is simply slow or the page was not drawing. Default `30`.
