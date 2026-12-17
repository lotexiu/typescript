# `audio/analog-equalizer`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`ANALOG_BAND_TYPES`](#analog_band_types) | constante | Every analog band type, in the order an equalizer usually lists them. |
| [`ANALOG_BAND_CONTROLS`](#analog_band_controls) | constante | The knobs each analog band type reads; the others are ignored. |
| [`ANALOG_GAIN_TYPES`](#analog_gain_types) | constante | The analog types that use `gain`. |
| [`ANALOG_BIQUAD_TYPES`](#analog_biquad_types) | constante | The analog types that a chain of ordinary biquad filters can reproduce exactly. |
| [`TAnalogBandType`](#tanalogbandtype) | tipo | The shape of an analog (RLC) equalizer band. `bell`, the passes, the shelves, `notch` and `allpass` have a second order biquad twin; `resonance`, `bandpass` and the two ladders are analog only (see `AnalogBandUtils.toBiquad`). |
| [`TAnalogBandControl`](#tanalogbandcontrol) | tipo | The knobs of a band; each type uses only some of them (see `ANALOG_BAND_CONTROLS`). |
| [`TAnalogBand`](#tanalogband) | tipo | One band of an analog equalizer. |
| [`TAnalogBiquadConversion`](#tanalogbiquadconversion) | tipo | Result of `AnalogBandUtils.toBiquad`. |
| [`AnalogBandUtils`](#analogbandutils) | classe | The math of analog (RLC) equalizer bands, the model Easy Effects calls `RLC (BT)`: each band is a chain of analog second order sections, drawn directly and turned into digital sections with the bilinear transform. It has types that no single biquad makes (`ladderpass`, `ladderrejection`, `bandpass`, `resonance`), so `toBiquad` rewrites a setting with ordinary biquad types where that is exact, and `biquadQuality` / `analogQuality` convert the Q between the two models, which is what an `APO (DR)` preset needs. Works without an audio context. |

---

## `ANALOG_BAND_TYPES`

constante · [src/audio/analog-equalizer/declarations.ts:4](../../../src/audio/analog-equalizer/declarations.ts#L4)

Every analog band type, in the order an equalizer usually lists them.

```ts
const ANALOG_BAND_TYPES: readonly TAnalogBandType[]
```

---

## `ANALOG_BAND_CONTROLS`

constante · [src/audio/analog-equalizer/declarations.ts:20](../../../src/audio/analog-equalizer/declarations.ts#L20)

The knobs each analog band type reads; the others are ignored.

```ts
const ANALOG_BAND_CONTROLS: Readonly<Record<TAnalogBandType, readonly TAnalogBandControl[]>>
```

### Estáticos

#### `off: []`

#### `bell: ['frequency', 'gain', 'quality']`

#### `highpass: ['frequency', 'quality']`

#### `highshelf: ['frequency', 'gain', 'quality']`

#### `lowpass: ['frequency', 'quality']`

#### `lowshelf: ['frequency', 'gain', 'quality']`

#### `notch: ['frequency', 'quality']`

#### `resonance: ['frequency', 'gain', 'quality']`

#### `allpass: ['frequency']`

#### `bandpass: ['frequency', 'quality', 'width']`

#### `ladderpass: ['frequency', 'gain', 'quality', 'width']`

#### `ladderrejection: ['frequency', 'gain', 'quality', 'width']`

---

## `ANALOG_GAIN_TYPES`

constante · [src/audio/analog-equalizer/declarations.ts:36](../../../src/audio/analog-equalizer/declarations.ts#L36)

The analog types that use `gain`.

```ts
const ANALOG_GAIN_TYPES: readonly TAnalogBandType[]
```

---

## `ANALOG_BIQUAD_TYPES`

constante · [src/audio/analog-equalizer/declarations.ts:41](../../../src/audio/analog-equalizer/declarations.ts#L41)

The analog types that a chain of ordinary biquad filters can reproduce exactly.

```ts
const ANALOG_BIQUAD_TYPES: readonly TAnalogBandType[]
```

---

## `TAnalogBandType`

tipo · [src/audio/analog-equalizer/types.ts:5](../../../src/audio/analog-equalizer/types.ts#L5)

The shape of an analog (RLC) equalizer band. `bell`, the passes, the shelves, `notch` and `allpass` have a second
order biquad twin; `resonance`, `bandpass` and the two ladders are analog only (see `AnalogBandUtils.toBiquad`).

```ts
type TAnalogBandType =
| 'off'
| 'bell'
| 'highpass'
| 'highshelf'
| 'lowpass'
| 'lowshelf'
| 'notch'
| 'resonance'
| 'allpass'
| 'bandpass'
| 'ladderpass'
| 'ladderrejection'
```

---

## `TAnalogBandControl`

tipo · [src/audio/analog-equalizer/types.ts:20](../../../src/audio/analog-equalizer/types.ts#L20)

The knobs of a band; each type uses only some of them (see `ANALOG_BAND_CONTROLS`).

```ts
type TAnalogBandControl = 'frequency' | 'gain' | 'quality' | 'width'
```

---

## `TAnalogBand`

tipo · [src/audio/analog-equalizer/types.ts:23](../../../src/audio/analog-equalizer/types.ts#L23)

One band of an analog equalizer.

```ts
type TAnalogBand = { … }
```

### Propriedades

#### `readonly type: TAnalogBandType`

Shape of the filter.

#### `readonly frequency: number`

Center or corner frequency, in hertz.

#### `readonly gain: number`

Boost or cut in decibels; only the types listed in `ANALOG_GAIN_TYPES` use it.

#### `readonly quality: number`

Analog Q: `0` is the widest and larger is narrower (or more resonant).

#### `readonly width: number`

Width in octaves, used by `bandpass` and the ladders.

#### `readonly slope: number`

How many identical stages are chained, `1` to `4`: a steeper slope.

---

## `TAnalogBiquadConversion`

tipo · [src/audio/analog-equalizer/types.ts:39](../../../src/audio/analog-equalizer/types.ts#L39)

Result of `AnalogBandUtils.toBiquad`.

```ts
type TAnalogBiquadConversion<TBand extends TAnalogBand> = { … }
```

Estende [`TAnalogBand`](analog-equalizer.md#tanalogband) — os membros herdados estão documentados lá.

### Propriedades

#### `readonly bands: readonly TBand[]`

Bands that make the same curve, using only the types in `ANALOG_BIQUAD_TYPES` where possible.

#### `readonly approximated: number`

How many original bands have no exact biquad equivalent and were kept or approximated.

---

## `AnalogBandUtils`

classe · [src/audio/analog-equalizer/utils.ts:19](../../../src/audio/analog-equalizer/utils.ts#L19)

The math of analog (RLC) equalizer bands, the model Easy Effects calls `RLC (BT)`: each band is a chain of analog
second order sections, drawn directly and turned into digital sections with the bilinear transform. It has types
that no single biquad makes (`ladderpass`, `ladderrejection`, `bandpass`, `resonance`), so `toBiquad` rewrites a
setting with ordinary biquad types where that is exact, and `biquadQuality` / `analogQuality` convert the Q between
the two models, which is what an `APO (DR)` preset needs. Works without an audio context.

```ts
class AnalogBandUtils
```

**Exemplo**

```ts
const band = { type: 'ladderpass', frequency: 1000, gain: 6, quality: 1, width: 4, slope: 1 } as const
AnalogBandUtils.response([band], [100, 1000, 10000]) // a flat plateau of +6 dB around 1 kHz
AnalogBandUtils.toBiquad([band]).bands // two high shelves that make the same curve
```

### Estáticos

#### `static response(bands: readonly TAnalogBand[], frequencies: readonly number[]): number[]`

Decibels of a chain of bands at each frequency, from the analog prototypes.

#### `static digitalSections(bands: readonly TAnalogBand[], sampleRate: number): number[][]`

Digital second order sections of a chain of bands at a sample rate, each as `[b0, b1, b2, a1, a2]` already
divided by `a0`: what an `AudioWorklet` or an `IIRFilterNode` chain needs. First order sections have `b2 = a2 = 0`.

#### `static toBiquad<TBand extends TAnalogBand>( bands: readonly TBand[], maximumBands: number = ANALOG_DEFAULTS.MAXIMUM_BANDS ): TAnalogBiquadConversion<TBand>`

Rewrites bands using the types that have a biquad twin (`ANALOG_BIQUAD_TYPES`) without changing the curve:
`resonance` is a `bell` with another Q, `ladderpass` is a high shelf at the lower edge plus a high shelf of the
opposite gain at the upper edge, and `ladderrejection` is a low shelf plus a high shelf. `bandpass` has no exact
twin and is kept; so is any band whose edges fall outside 10 Hz to 22 kHz, and both count in `approximated`.
Other properties of the bands (like `solo` and `mute`) are copied to every band that replaces them.

#### `static biquadQuality(band: TAnalogBand): number`

The Q a biquad of the same type needs to draw the same curve as this analog band: what an `APO (DR)` preset
stores. Meaningful for `bell`, the shelves, the passes and `notch`; other types return the analog Q unchanged.

#### `static analogQuality( type: TAnalogBandType, biquadQuality: number, gain: number, slope: number ): number`

The reverse of `biquadQuality`: the analog Q that draws the same curve as a biquad of `type` with `biquadQuality`.

#### `static needsQualityConversion(type: TAnalogBandType): boolean`

Whether the band's analog Q differs from the Q of its biquad twin, so a conversion is needed.
