# `composables/stored-signal`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`StoredSignal`](#storedsignal) | tipo | A signal that survives a reload. `flush()` writes a pending change now; `forget()` goes back to the initial value and removes the key. |
| [`storedSignal`](#storedsignal) | função | A signal kept in `localStorage` (or any `storage` with the same three methods). It reads the stored value on creation, checks it with `accept`, and writes after changes rest for `delay` ms. A full, blocked or missing storage never throws: the signal just stops being kept. `dispose()` writes what is pending and stops. |
| [`TStorage`](#tstorage) | tipo | Where a `storedSignal` keeps its value. `localStorage` and `sessionStorage` fit as they are; the optional methods let a storage tell about changes made elsewhere and about the last moment to write (`StorageUtils` of `@lotexiu/dom` adds both). |
| [`TStoredSignalOptions`](#tstoredsignaloptions) | tipo | Options of `storedSignal`. |

---

## `StoredSignal`

tipo · [src/composables/stored-signal/model.ts:7](../../../src/composables/stored-signal/model.ts#L7)

A signal that survives a reload. `flush()` writes a pending change now; `forget()` goes back to the initial value and removes the key.

```ts
type StoredSignal<T> = Signal<T> & {
	/** Writes a pending change now instead of waiting. */
	flush(): void;
	/** Goes back to the initial value and removes the key from the storage. */
	forget(): void;
}
```

---

## `storedSignal`

função · [src/composables/stored-signal/model.ts:30](../../../src/composables/stored-signal/model.ts#L30)

A signal kept in `localStorage` (or any `storage` with the same three methods). It reads the stored value on creation, checks it with
`accept`, and writes after changes rest for `delay` ms. A full, blocked or missing storage never throws: the signal just stops being kept.
`dispose()` writes what is pending and stops.

```ts
function storedSignal<T>(key: string, initial: T, options: TStoredSignalOptions<T> = {}): StoredSignal<T>
```

**Exemplo**

```ts
const volume = storedSignal('player.volume', 0.8, { accept: (stored) => typeof stored === 'number' })
volume.set(0.5)
```

---

## `TStorage`

tipo · [src/composables/stored-signal/types.ts:7](../../../src/composables/stored-signal/types.ts#L7)

Where a `storedSignal` keeps its value. `localStorage` and `sessionStorage` fit as they are; the optional methods let a storage tell about
changes made elsewhere and about the last moment to write (`StorageUtils` of `@lotexiu/dom` adds both).

```ts
type TStorage = { … }
```

### Métodos

#### `getItem(key: string): string | null`

The stored text, or `null` when there is none.

#### `setItem(key: string, text: string): void`

Stores the text.

#### `removeItem(key: string): void`

Forgets the key.

#### `onChange?(key: string, listener: () => void): TValueUnsubscribe`

Calls `listener` when the key is changed by someone else, such as another tab.

#### `onLastChance?(listener: () => void): TValueUnsubscribe`

Calls `listener` when writes can no longer wait, such as when the page closes.

---

## `TStoredSignalOptions`

tipo · [src/composables/stored-signal/types.ts:21](../../../src/composables/stored-signal/types.ts#L21)

Options of `storedSignal`.

```ts
type TStoredSignalOptions<T> = { … }
```

### Propriedades

#### `readonly storage?: TStorage`

Where to keep it. Default: `localStorage`, or nowhere when there is none (a server, a worker).

#### `readonly accept?: (stored: unknown) => boolean`

Whether what was read is still valid; when not, the initial value is used. Stored data may come from an older version of the app. Default: accepts anything.

#### `readonly serialize?: (value: T) => string`

Turns the value into text. Default `JSON.stringify`.

#### `readonly parse?: (text: string) => unknown`

Turns the text back. Default `JSON.parse`.

#### `readonly delay?: number`

How long the value must rest before it is written, in milliseconds, so dragging a slider writes once. Default `300`.
