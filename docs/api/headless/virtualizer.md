# `headless/virtualizer`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`Virtualizer`](#virtualizer) | classe | Which items of a long list to render: only those in (or near) the viewport, plus the space the others would take. The adapter reports the scroll position and the viewport length; the list renders `items()` between two spacers. |
| [`TVirtualItem`](#tvirtualitem) | tipo | One row (or column) to render: its place in the list, where it starts and how long it is. |
| [`TVirtualRange`](#tvirtualrange) | tipo | The slice of the list to render; `last` is exclusive. |
| [`TVirtualAlignment`](#tvirtualalignment) | tipo | Where `scrollToIndex` puts the item in the viewport. |
| [`TVirtualizerOptions`](#tvirtualizeroptions) | tipo | Options of a `Virtualizer`. |
| [`VirtualizerUtils`](#virtualizerutils) | classe | Arithmetic of rendering only the visible part of a long list. |

---

## `Virtualizer`

classe · [src/headless/virtualizer/model.ts:18](../../../src/headless/virtualizer/model.ts#L18)

Which items of a long list to render: only those in (or near) the viewport, plus the space the others would take.
The adapter reports the scroll position and the viewport length; the list renders `items()` between two spacers.

```ts
class Virtualizer
```

**Exemplo**

```ts
const rows = new Virtualizer({ count: 100_000, itemSize: 32, viewportSize: 400 })
<div onScroll={(event) => rows.scroll(event.currentTarget.scrollTop)} style={{ height: 400, overflow: 'auto' }}>
  <div style={{ height: rows.totalSize() }}>{rows.items().map((item) => <Row key={item.index} style={{ position: 'absolute', top: item.start }} />)}</div>
</div>
```

### Construtor

#### `constructor(options: TVirtualizerOptions)`

### Propriedades

#### `readonly count: TReactive<number>`

How many items the list has.

#### `readonly viewportSize: Signal<number>`

Length of the visible area.

#### `readonly scrollOffset: Signal<number>`

How far the list is scrolled.

#### `readonly overscan: number`

Items rendered beyond each edge of the viewport.

#### `readonly totalSize: Computed<number>`

Length of the whole list.

#### `readonly range: Computed<TVirtualRange>`

The indexes to render.

#### `readonly items: Computed<readonly TVirtualItem[]>`

The items to render with their start and size.

#### `readonly spaceBefore: Computed<number>`

Length the items before the rendered ones take.

#### `readonly spaceAfter: Computed<number>`

Length the items after the rendered ones take.

### Métodos

#### `scroll(offset: number): void`

Sets how far the list is scrolled.

#### `resize(size: number): void`

Sets the length of the visible area.

#### `offsetOf(index: number): number`

Where an item starts, as a scroll position.

#### `scrollToIndex(index: number, alignment: TVirtualAlignment = 'auto'): number`

Scrolls so the item is in view (`auto` moves the least, the others pin it to the start, center or end) and returns the new position.

---

## `TVirtualItem`

tipo · [src/headless/virtualizer/types.ts:4](../../../src/headless/virtualizer/types.ts#L4)

One row (or column) to render: its place in the list, where it starts and how long it is.

```ts
type TVirtualItem = { … }
```

### Propriedades

#### `readonly index: number`

Position in the list.

#### `readonly start: number`

Distance from the start of the list.

#### `readonly size: number`

Length along the scroll axis.

---

## `TVirtualRange`

tipo · [src/headless/virtualizer/types.ts:14](../../../src/headless/virtualizer/types.ts#L14)

The slice of the list to render; `last` is exclusive.

```ts
type TVirtualRange = { … }
```

### Propriedades

#### `readonly first: number`

First index to render.

#### `readonly last: number`

One past the last index to render.

---

## `TVirtualAlignment`

tipo · [src/headless/virtualizer/types.ts:22](../../../src/headless/virtualizer/types.ts#L22)

Where `scrollToIndex` puts the item in the viewport.

```ts
type TVirtualAlignment = 'start' | 'center' | 'end' | 'auto'
```

---

## `TVirtualizerOptions`

tipo · [src/headless/virtualizer/types.ts:25](../../../src/headless/virtualizer/types.ts#L25)

Options of a `Virtualizer`.

```ts
type TVirtualizerOptions = { … }
```

### Propriedades

#### `readonly count: TMaybeReactive<number>`

How many items the list has. Static or reactive.

#### `readonly itemSize: number | ((index: number) => number)`

Length of every item, or a function of the index for items of different lengths.

#### `readonly viewportSize?: number`

Length of the visible area. Adapters set it from the scroll container. Default `0`.

#### `readonly overscan?: number`

Items rendered beyond each edge of the viewport. Default `3`.

---

## `VirtualizerUtils`

classe · [src/headless/virtualizer/utils.ts:4](../../../src/headless/virtualizer/utils.ts#L4)

Arithmetic of rendering only the visible part of a long list.

```ts
class VirtualizerUtils
```

### Estáticos

#### `static offsets(count: number, sizeOf: (index: number) => number): Float64Array`

Where each item starts, as running totals: entry `index` is the start of item `index`, and the last entry is the total length.

#### `static indexAt(offsets: Float64Array, position: number): number`

Index of the item that contains the position (the last one when it is past the end).

#### `static range(offsets: Float64Array, scrollOffset: number, viewportSize: number, overscan: number): TVirtualRange`

The indexes to render for a scroll position and viewport, with `overscan` extra items on each side.
