# `keymap`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`Keymap`](#keymap) | classe | Keyboard shortcuts of an app, that the user can change: which combination runs each action, what is already taken, and a handler for `keydown`. It has no DOM and no texts; show the combinations with `KeymapUtils.labels` and keep the choices by passing a `storedSignal` as `bindings`. |
| [`TKeyCombinationIntent`](#tkeycombinationintent) | tipo | The part of a keyboard event a `Keymap` reads. A DOM `KeyboardEvent` fits as is. |
| [`TKeymapAction`](#tkeymapaction) | tipo | One action of a `Keymap`. |
| [`TKeymapBindings`](#tkeymapbindings) | tipo | Combinations chosen by the user, by action id; an empty text means "no key". |
| [`TKeymapOptions`](#tkeymapoptions) | tipo | Options of `Keymap`. |
| [`TKeymapProblem`](#tkeymapproblem) | tipo | Why a combination was refused: `incomplete` (no Ctrl or Alt and not a function key), `reserved`, or `taken` by another action. |
| [`TKeyLabelOptions`](#tkeylabeloptions) | tipo | Options of `KeymapUtils.labels`. |
| [`KeymapUtils`](#keymaputils) | classe | Key combinations as text, always written the same way: `Ctrl`, `Alt`, `Shift` and the key, joined by `+` (`'Ctrl+Shift+K'`, `'Alt+ArrowLeft'`, `'Ctrl+/'`). Command counts as `Ctrl`, so one combination serves every system. |

---

## `Keymap`

classe · [src/keymap/model.ts:21](../../src/keymap/model.ts#L21)

Keyboard shortcuts of an app, that the user can change: which combination runs each action, what is already taken, and a handler for
`keydown`. It has no DOM and no texts; show the combinations with `KeymapUtils.labels` and keep the choices by passing a `storedSignal`
as `bindings`.

```ts
class Keymap<const Id extends string>
```

Estende `string`.

**Exemplo**

```ts
const keymap = new Keymap({
	actions: { search: { keys: 'Ctrl+K', run: openSearch }, theme: { run: toggleTheme } },
	bindings: storedSignal('app.keys', {}),
	reserved: ['Ctrl+T', 'Ctrl+W'],
})
window.addEventListener('keydown', keymap.keydown)
keymap.bind('theme', 'Ctrl+K') // { reason: 'taken', by: 'search' }
```

### Construtor

#### `constructor(options: TKeymapOptions<Id>)`

### Propriedades

#### `readonly actions: Readonly<Record<Id, TKeymapAction>>`

The actions, by id.

#### `readonly bindings: TWritable<TKeymapBindings>`

The user's choices, only for the actions that were changed.

#### `readonly combinations: Computed<ReadonlyMap<string, Id>>`

Combination of every action that has one.

### Métodos

#### `keydown(event: TKeyCombinationIntent): boolean`

Runs the action bound to the pressed combination; calls `preventDefault` and returns `true` when there was one. A key held down runs it once.

#### `combinationOf(id: Id): string`

Combination of an action, `''` when it has none. Reactive.

#### `isChanged(id: Id): boolean`

Whether the user changed the combination of an action. Reactive.

#### `actionFor(event: TKeyCombinationIntent): Id | undefined`

The action an event asks for, without running it.

#### `problemWith(id: Id, keys: string): TKeymapProblem<Id> | undefined`

Why an action cannot have a combination, or `undefined` when it can.

#### `bind(id: Id, keys: string): TKeymapProblem<Id> | undefined`

Gives an action another combination, unless there is a problem with it, which is returned.

#### `unbind(id: Id): void`

Leaves an action without a combination.

#### `restore(id?: Id): void`

Goes back to the standard combination of one action, or of all.

---

## `TKeyCombinationIntent`

tipo · [src/keymap/types.ts:4](../../src/keymap/types.ts#L4)

The part of a keyboard event a `Keymap` reads. A DOM `KeyboardEvent` fits as is.

```ts
type TKeyCombinationIntent = TKeyIntent & {
	/** The `KeyboardEvent.code` value; letters and digits are read from it, so `Alt+N` works where Alt types another character. */
	readonly code?: string;
	/** True while the key is held down. */
	readonly repeat?: boolean;
	/** Used to tell AltGr, which types characters, from Ctrl+Alt. */
	getModifierState?(key: string): boolean;
}
```

---

## `TKeymapAction`

tipo · [src/keymap/types.ts:14](../../src/keymap/types.ts#L14)

One action of a `Keymap`.

```ts
type TKeymapAction = { … }
```

### Propriedades

#### `readonly keys?: string`

Standard combination, such as `'Ctrl+K'`. Leave out for an action the user may bind but that has no key by default.

#### `readonly run: () => void`

What it does.

#### `readonly enabled?: () => boolean`

When false the key press goes on as if nothing were bound to it. Default: always enabled.

---

## `TKeymapBindings`

tipo · [src/keymap/types.ts:24](../../src/keymap/types.ts#L24)

Combinations chosen by the user, by action id; an empty text means "no key".

```ts
type TKeymapBindings = Readonly<Record<string, string>>
```

---

## `TKeymapOptions`

tipo · [src/keymap/types.ts:27](../../src/keymap/types.ts#L27)

Options of `Keymap`.

```ts
type TKeymapOptions<Id extends string> = { … }
```

Estende `string`.

### Propriedades

#### `readonly actions: Readonly<Record<Id, TKeymapAction>>`

The actions, by id.

#### `readonly bindings?: TWritable<TKeymapBindings>`

Where the user's choices are kept: a `signal`, or a `storedSignal` to remember them. Default: a new signal.

#### `readonly reserved?: readonly string[]`

Combinations that cannot be chosen, such as the browser's own.

---

## `TKeymapProblem`

tipo · [src/keymap/types.ts:37](../../src/keymap/types.ts#L37)

Why a combination was refused: `incomplete` (no Ctrl or Alt and not a function key), `reserved`, or `taken` by another action.

```ts
type TKeymapProblem<Id extends string> = { readonly reason: 'incomplete' | 'reserved' } | { readonly reason: 'taken'; readonly by: Id }
```

Estende `string`.

---

## `TKeyLabelOptions`

tipo · [src/keymap/types.ts:40](../../src/keymap/types.ts#L40)

Options of `KeymapUtils.labels`.

```ts
type TKeyLabelOptions = { … }
```

### Propriedades

#### `readonly apple?: boolean`

Shows ⌘ and ⌥ instead of Ctrl and Alt.

#### `readonly names?: Readonly<Record<string, string>>`

Names for keys, e.g. `{ Space: 'Espaço' }`.

---

## `KeymapUtils`

classe · [src/keymap/utils.ts:8](../../src/keymap/utils.ts#L8)

Key combinations as text, always written the same way: `Ctrl`, `Alt`, `Shift` and the key, joined by `+` (`'Ctrl+Shift+K'`, `'Alt+ArrowLeft'`,
`'Ctrl+/'`). Command counts as `Ctrl`, so one combination serves every system.

```ts
class KeymapUtils
```

### Estáticos

#### `static combination(event: TKeyCombinationIntent): string | undefined`

The combination being pressed, or `undefined` for a modifier alone and for AltGr. Letters, and digits without Shift, are read by their
place on the keyboard; symbols by what they type, without `Shift`, because each layout puts them on another key.

#### `static normalize(combination: string): string`

Writes a combination typed by hand in the standard form: `'shift + ctrl + k'` gives `'Ctrl+Shift+K'`.

#### `static parts(combination: string): readonly string[]`

The keys of a combination, in order; empty for no combination.

#### `static labels(combination: string, options: TKeyLabelOptions = {}): readonly string[]`

The keys as they are printed on a keyboard, ready for one `<kbd>` each.

**Exemplo**

```ts
KeymapUtils.labels('Alt+ArrowLeft') // ['Alt', '←']
```

#### `static isComplete(combination: string): boolean`

Whether a combination is safe to listen to everywhere: it has Ctrl or Alt, or is a function key, so it never takes a letter from a text field.
