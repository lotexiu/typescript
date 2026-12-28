# `headless/layer`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`LayerStack`](#layerstack) | classe | Order in which overlays (dialogs, menus, popovers, open selects) were opened. Only the topmost one reacts to Escape or to a click outside, so closing a menu inside a dialog never closes the dialog too. Controls register themselves in `LayerStack.shared` unless given another stack. |

---

## `LayerStack`

classe · [src/headless/layer/model.ts:15](../../../src/headless/layer/model.ts#L15)

Order in which overlays (dialogs, menus, popovers, open selects) were opened. Only the topmost one reacts to
Escape or to a click outside, so closing a menu inside a dialog never closes the dialog too.
Controls register themselves in `LayerStack.shared` unless given another stack.

An overlay created already open only takes its place when its content is drawn (`enter`), so a control that was created and
thrown away, as React's StrictMode does, never stays above the others.

```ts
class LayerStack
```

### Estáticos

#### `static readonly shared = new LayerStack()`

The stack every overlay uses by default.

### Propriedades

#### `readonly layers: Computed<readonly string[]>`

Ids of the open layers, oldest first.

#### `readonly top: Computed<string | undefined>`

Id of the most recently opened layer, if any.

### Métodos

#### `push(id: string): void`

Puts `id` on top (moving it if already there).

#### `enter(id: string): void`

Puts `id` on top when it was created already open and nobody had drawn it yet. Does nothing otherwise.

#### `remove(id: string): void`

Takes `id` out of the stack.

#### `isTop(id: string): boolean`

Whether `id` is the topmost layer. Controls sharing one open state count as the same layer. Reactive.

#### `track(id: string, open: TReactive<boolean>): TValueUnsubscribe`

Keeps `id` in the stack while `open` is true. Returns the function that stops tracking (and removes it).
