# `headless/number-field`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`NumberField`](#numberfield) | classe | A number typed in a text input, with bounds, step, arrows and the mouse wheel. |
| [`TNumberFieldWheel`](#tnumberfieldwheel) | tipo | When the mouse wheel changes a `NumberField`: only while it has focus (so scrolling the page never edits it), always, or never. |
| [`TNumberFieldOptions`](#tnumberfieldoptions) | tipo | Options of a `NumberField`. Without `min` and `max` the value is unbounded; without `step` any value is kept and keys move by 1. |
| [`TWheelIntent`](#twheelintent) | tipo | The part of a wheel event a `NumberField` reads. |
| [`NumberFieldUtils`](#numberfieldutils) | classe | Pure helpers of a `NumberField`: reading typed text and fitting a value into bounds that may be open (`-Infinity`/`Infinity`). |

---

## `NumberField`

classe · [src/headless/number-field/model.ts:25](../../../src/headless/number-field/model.ts#L25)

A number typed in a text input, with bounds, step, arrows and the mouse wheel.

While the person types, `input(text)` keeps a draft and `text` shows it; `commit()` (Enter or `blur`) reads the draft and writes the
value, and Escape goes back. Enter with nothing typed is left alone, so it still submits the surrounding form. Arrows step by `step` (Shift for `largeStep`), PageUp/PageDown by `largeStep`, Home/End go to the bounds; `stepper` replaces the step for scales that are not linear.
The wheel, wired to `wheel(event)`, steps only while the field has focus by default, so scrolling the page past it never edits it.

Anatomy: `parts.input()` (`role="spinbutton"`).

```ts
class NumberField extends Control<number>
```

Estende [`Control`](control.md#control) — os membros herdados estão documentados lá.

**Exemplo**

```ts
const gain = new NumberField({ min: -24, max: 24, step: 0.5, value: 0 })
<input {...gain.parts.input()} value={gain.text()} onInput={(event) => gain.input(event.target.value)} onKeyDown={gain.keydown} onFocus={gain.focus} onBlur={gain.blur} />
input.addEventListener('wheel', gain.wheel, { passive: false })
```

### Construtor

#### `constructor(options: TNumberFieldOptions = {})`

### Propriedades

#### `readonly range: TRange`

Bounds and step; open bounds are `-Infinity` and `Infinity`.

#### `readonly largeStep: number`

Distance for PageUp/PageDown and Shift.

#### `readonly wheelMode: TNumberFieldWheel`

When the wheel steps the value.

#### `readonly focused: Signal<boolean>`

The field has focus.

#### `readonly editing: Signal<boolean>`

The person typed something not yet committed.

#### `readonly draft: Signal<string>`

What the person is typing.

#### `readonly formatted: Computed<string>`

The value through `format`.

#### `readonly text: Computed<string>`

The text to show in the input: the draft while editing, the formatted value otherwise.

#### `readonly invalid: Computed<boolean>`

The draft is not a number.

### Métodos

#### `focus(): void`

Call when the input gains focus.

#### `blur(): void`

Call when the input loses focus; commits the draft.

#### `input(text: string): void`

Call on every change with the input's text. Keeps it as a draft until `commit`.

#### `commit(): boolean`

Writes the draft as the value when it is a number, then shows the formatted value again. Returns whether the value changed.

#### `revert(): void`

Drops the draft and shows the value again.

#### `increment(large = false): boolean`

One step up, or a large one (after committing the draft).

#### `decrement(large = false): boolean`

One step down, or a large one (after committing the draft).

#### `wheel(event: TWheelIntent): boolean`

Wheel handler: steps up when scrolling up, by `largeStep` with Shift. Respects `wheelMode`; calls `preventDefault` and returns `true` when it handled the event.

#### `parts.input(): TAttributes`

---

## `TNumberFieldWheel`

tipo · [src/headless/number-field/types.ts:5](../../../src/headless/number-field/types.ts#L5)

When the mouse wheel changes a `NumberField`: only while it has focus (so scrolling the page never edits it), always, or never.

```ts
type TNumberFieldWheel = 'focused' | 'always' | 'never'
```

---

## `TNumberFieldOptions`

tipo · [src/headless/number-field/types.ts:8](../../../src/headless/number-field/types.ts#L8)

Options of a `NumberField`. Without `min` and `max` the value is unbounded; without `step` any value is kept and keys move by 1.

```ts
type TNumberFieldOptions = TControlOptions<number> &
Partial<TRange> & {
	/** Distance for PageUp/PageDown and Shift with arrows or wheel. Default `step * 10`. */
	readonly largeStep?: number;
	/** The text shown for a value. Default `String`. */
	readonly format?: (value: number) => string;
	/** Reads what the user typed, or `undefined` when it is not a number. Default `NumberFieldUtils.parse` (accepts `,` or `.` as decimal separator). */
	readonly parse?: (text: string) => number | undefined;
	/** The next value for one step up (`direction` 1) or down (-1), `large` for PageUp/PageDown and Shift. Default: adds `step` or `largeStep`; pass one for steps that are not linear, like semitones on a frequency. */
	readonly stepper?: (value: number, direction: 1 | -1, large: boolean) => number;
	/** When the wheel steps the value. Default `focused`. */
	readonly wheel?: TNumberFieldWheel;
}
```

---

## `TWheelIntent`

tipo · [src/headless/number-field/types.ts:23](../../../src/headless/number-field/types.ts#L23)

The part of a wheel event a `NumberField` reads.

```ts
type TWheelIntent = { … }
```

### Propriedades

#### `readonly deltaY: number`

Vertical scroll amount; negative scrolls up and increases the value.

#### `readonly deltaX?: number`

Horizontal scroll amount. Browsers turn Shift with a vertical wheel into a horizontal scroll, so it counts when `deltaY` is 0.

#### `readonly shiftKey?: boolean`

Shift was held: moves by `largeStep`.

#### `readonly preventDefault?: () => void`

Called when the wheel was used, so the page does not scroll.

---

## `NumberFieldUtils`

classe · [src/headless/number-field/utils.ts:9](../../../src/headless/number-field/utils.ts#L9)

Pure helpers of a `NumberField`: reading typed text and fitting a value into bounds that may be open (`-Infinity`/`Infinity`).

```ts
class NumberFieldUtils
```

### Estáticos

#### `static parse(text: string): number | undefined`

Reads a number typed by a person: ignores spaces, takes `,` or `.` as the decimal separator (when both appear, the last one is the
decimal and the other groups thousands), the `−` sign and an exponent (`1e3`), like the native number input. Returns `undefined` for
empty or invalid text, including the radix prefixes JavaScript would read (`0x10`, `0b1`, `0o7`) and `Infinity`.

#### `static wheelDelta(event: TWheelIntent): number`

The scroll amount of a wheel event: `deltaY`, or `deltaX` when `deltaY` is 0 (what browsers send for Shift with a vertical wheel). Negative means up.

#### `static normalize(value: number, range: TRange): number`

Clamps to the bounds and snaps to the step (counted from `min`, or from 0 when `min` is open), without floating point drift.
