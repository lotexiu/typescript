# `composables/resource`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`resource`](#resource) | função | Data that loads by itself whenever `request` changes. A newer request aborts the one before it, so answers never arrive out of order and `fetch` stops spending the network. Return `undefined` from `request` to load nothing. To run something on demand, such as saving a form, use `task`. |
| [`TResourceStatus`](#tresourcestatus) | tipo | `idle`: nothing was asked for. `loading`: the first answer, or the answer to a new request, is on its way. `ready` and `failed`: it arrived or not. |
| [`TResourceOptions`](#tresourceoptions) | tipo | Options of `resource`. |
| [`TResource`](#tresource) | tipo | What `resource` returns. |

---

## `resource`

função · [src/composables/resource/model.ts:14](../../../src/composables/resource/model.ts#L14)

Data that loads by itself whenever `request` changes. A newer request aborts the one before it, so answers never arrive out of order and
`fetch` stops spending the network. Return `undefined` from `request` to load nothing. To run something on demand, such as saving a form,
use `task`.

```ts
function resource<Request, T, E = unknown>(
	request: () => Request | undefined,
	load: (request: Request, abort: AbortSignal) => Promise<T>,
	options: TResourceOptions = {}
): TResource<T, E>
```

**Exemplo**

```ts
const search = resource(() => query() || undefined, async (text, abort) => (await fetch(`/search?q=${encodeURIComponent(text)}`, { signal: abort })).json(), { delay: 250 })
search.status() // 'idle' | 'loading' | 'ready' | 'failed'
```

---

## `TResourceStatus`

tipo · [src/composables/resource/types.ts:5](../../../src/composables/resource/types.ts#L5)

`idle`: nothing was asked for. `loading`: the first answer, or the answer to a new request, is on its way. `ready` and `failed`: it arrived or not.

```ts
type TResourceStatus = 'idle' | 'loading' | 'ready' | 'failed'
```

---

## `TResourceOptions`

tipo · [src/composables/resource/types.ts:8](../../../src/composables/resource/types.ts#L8)

Options of `resource`.

```ts
type TResourceOptions = { … }
```

### Propriedades

#### `readonly delay?: TLazy<number>`

Waits this many milliseconds without a new request before loading, e.g. while someone types. Default `0`.

---

## `TResource`

tipo · [src/composables/resource/types.ts:14](../../../src/composables/resource/types.ts#L14)

What `resource` returns.

```ts
type TResource<T, E = unknown> = { … }
```

### Propriedades

#### `readonly data: Computed<T | undefined>`

The last answer. It stays while a new one loads, and is dropped when there is no request.

#### `readonly error: Computed<E | undefined>`

What the last load threw, if it failed.

#### `readonly status: Computed<TResourceStatus>`

Where the current request stands.

#### `readonly loading: Computed<boolean>`

Whether an answer is on its way.

### Métodos

#### `reload(): void`

Loads the current request again.

#### `dispose(): void`

Aborts and stops following the request.
