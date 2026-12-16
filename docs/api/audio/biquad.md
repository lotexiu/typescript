# `audio/biquad`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`BIQUAD_TYPES`](#biquad_types) | constante | Every filter shape, in the order an equalizer usually lists them. |
| [`BIQUAD_GAIN_TYPES`](#biquad_gain_types) | constante | The shapes that use `gain`; the others ignore it. |
| [`TBiquadType`](#tbiquadtype) | tipo | The shape of a second order filter, with the names `BiquadFilterNode` uses. |
| [`TBiquadFilter`](#tbiquadfilter) | tipo | One band of an equalizer. |
| [`TBiquadCoefficients`](#tbiquadcoefficients) | tipo | Transfer function of a filter, normalized so that `feedback[0]` is 1: the shape `IIRFilterNode` takes. |
| [`BiquadUtils`](#biquadutils) | classe | The math of equalizer bands, with the formulas of the Web Audio specification: the curve you draw is the sound a `BiquadFilterNode` makes. Works without an audio context, so it also serves charts, tests and offline processing. |

---

## `BIQUAD_TYPES`

constante · [src/audio/biquad/declarations.ts:4](../../../src/audio/biquad/declarations.ts#L4)

Every filter shape, in the order an equalizer usually lists them.

```ts
const BIQUAD_TYPES: readonly TBiquadType[]
```

---

## `BIQUAD_GAIN_TYPES`

constante · [src/audio/biquad/declarations.ts:7](../../../src/audio/biquad/declarations.ts#L7)

The shapes that use `gain`; the others ignore it.

```ts
const BIQUAD_GAIN_TYPES: readonly TBiquadType[]
```

---

## `TBiquadType`

tipo · [src/audio/biquad/types.ts:2](../../../src/audio/biquad/types.ts#L2)

The shape of a second order filter, with the names `BiquadFilterNode` uses.

```ts
type TBiquadType = 'peaking' | 'lowshelf' | 'highshelf' | 'lowpass' | 'highpass' | 'notch' | 'bandpass' | 'allpass'
```

---

## `TBiquadFilter`

tipo · [src/audio/biquad/types.ts:5](../../../src/audio/biquad/types.ts#L5)

One band of an equalizer.

```ts
type TBiquadFilter = { … }
```

### Propriedades

#### `readonly type: TBiquadType`

Shape of the filter.

#### `readonly frequency: number`

Center or corner frequency, in hertz.

#### `readonly gain?: number`

Boost or cut in decibels; only `peaking` and the shelves use it. Default `0`.

#### `readonly quality?: number`

Linear Q: larger is narrower (or more resonant). Shelves ignore it. Default `Math.SQRT1_2`.

---

## `TBiquadCoefficients`

tipo · [src/audio/biquad/types.ts:17](../../../src/audio/biquad/types.ts#L17)

Transfer function of a filter, normalized so that `feedback[0]` is 1: the shape `IIRFilterNode` takes.

```ts
type TBiquadCoefficients = { … }
```

### Propriedades

#### `readonly feedforward: readonly [number, number, number]`

Numerator: b0, b1, b2.

#### `readonly feedback: readonly [number, number, number]`

Denominator: a0, a1, a2.

---

## `BiquadUtils`

classe · [src/audio/biquad/utils.ts:13](../../../src/audio/biquad/utils.ts#L13)

The math of equalizer bands, with the formulas of the Web Audio specification: the curve you draw is the sound a
`BiquadFilterNode` makes. Works without an audio context, so it also serves charts, tests and offline processing.

```ts
class BiquadUtils
```

**Exemplo**

```ts
const bands = [{ type: 'peaking', frequency: 1000, gain: 6, quality: 1.4 }]
BiquadUtils.response(bands, [100, 1000, 10000], 48000) // ≈ [0.1, 6, 0.1]
```

### Estáticos

#### `static coefficients(filter: TBiquadFilter, sampleRate: number): TBiquadCoefficients`

The normalized transfer function of one filter at a sample rate.

#### `static gainAt({ feedforward, feedback }: TBiquadCoefficients, frequency: number, sampleRate: number): number`

How many decibels a filter adds or removes at `frequency`.

#### `static response(filters: readonly TBiquadFilter[], frequencies: readonly number[], sampleRate: number): number[]`

Decibels of a chain of filters at each frequency.

#### `static nodeQuality(type: TBiquadType, quality: number = BIQUAD_DEFAULTS.QUALITY): number`

The value to assign to `BiquadFilterNode.Q.value`: that node takes decibels for `lowpass` and `highpass`.
