# `headless/window-manager`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`WindowManager`](#windowmanager) | classe | The set of windows on a desktop: which are open, which is in front, which one has the focus and where a new one appears. Each window is a `WindowFrame`; the manager keeps them in stacking order (last is on top) and drives focus, minimizing and closing, as a taskbar needs. |
| [`TManagedWindow`](#tmanagedwindow) | tipo | A window the manager knows: its id, its geometry and whatever the app attaches (title, icon, content). |
| [`TWindowManagerOptions`](#twindowmanageroptions) | tipo | Options of a `WindowManager`. |
| [`TOpenWindowOptions`](#topenwindowoptions) | tipo | What to open: the geometry (`size` positions it in cascade) and the app's data. |

---

## `WindowManager`

classe · [src/headless/window-manager/model.ts:19](../../../src/headless/window-manager/model.ts#L19)

The set of windows on a desktop: which are open, which is in front, which one has the focus and where a new one appears.
Each window is a `WindowFrame`; the manager keeps them in stacking order (last is on top) and drives focus, minimizing and closing,
as a taskbar needs.

```ts
class WindowManager<Data = unknown>
```

**Exemplo**

```ts
const desk = new WindowManager<{ title: string }>({ bounds: viewport })
desk.open('notes', { size: { width: 420, height: 300 }, data: { title: 'Notes' } })
desk.windows().map((managed) => desk.layerOf(managed.id))
```

### Construtor

#### `constructor(options: TWindowManagerOptions = {})`

### Propriedades

#### `readonly bounds: TReactive<TRect | undefined>`

Area windows open inside and are kept in.

#### `readonly windows: Signal<readonly TManagedWindow<Data>[]>`

Open windows from the back to the front.

#### `readonly active: Computed<TManagedWindow<Data> | undefined>`

The window in front that is not minimized; it has the focus.

#### `readonly visible: Computed<readonly TManagedWindow<Data>[]>`

The windows that are not minimized, from the back to the front.

### Métodos

#### `open(id: string, options: TOpenWindowOptions<Data>): TManagedWindow<Data>`

Opens a window (or brings the open one with that id to the front) and focuses it.

#### `close(id: string): boolean`

Closes a window and releases its frame.

#### `focus(id: string): boolean`

Brings a window to the front, restoring it when minimized.

#### `toggle(id: string): boolean`

What a taskbar button does: minimizes the focused window, otherwise brings the window forward.

#### `minimizeAll(): void`

Minimizes every window.

#### `closeAll(): void`

Closes every window.

#### `get(id: string): TManagedWindow<Data> | undefined`

The window with that id.

#### `layerOf(id: string): number`

Stacking position of a window, from `0` at the back (use it as `z-index`).

---

## `TManagedWindow`

tipo · [src/headless/window-manager/types.ts:6](../../../src/headless/window-manager/types.ts#L6)

A window the manager knows: its id, its geometry and whatever the app attaches (title, icon, content).

```ts
type TManagedWindow<Data = unknown> = { … }
```

### Propriedades

#### `readonly id: string`

Unique id.

#### `readonly frame: WindowFrame`

Geometry and state.

#### `readonly data: Data`

What the app attached when opening it.

---

## `TWindowManagerOptions`

tipo · [src/headless/window-manager/types.ts:16](../../../src/headless/window-manager/types.ts#L16)

Options of a `WindowManager`.

```ts
type TWindowManagerOptions = { … }
```

### Propriedades

#### `readonly bounds?: TMaybeReactive<TRect | undefined>`

Area windows open inside and are kept in (usually the viewport minus the taskbar). Static or reactive.

#### `readonly cascadeStep?: number`

Distance between the corners of windows opened one after the other. Default `32`.

---

## `TOpenWindowOptions`

tipo · [src/headless/window-manager/types.ts:24](../../../src/headless/window-manager/types.ts#L24)

What to open: the geometry (`size` positions it in cascade) and the app's data.

```ts
type TOpenWindowOptions<Data = unknown> = { … }
```

### Propriedades

#### `readonly rect?: TRect`

Rectangle to open at; without it the window opens in cascade with `size`.

#### `readonly size?: TSize`

Size when there is no `rect`. Default `480` by `320`.

#### `readonly minimum?: TSize`

Smallest size of the window.

#### `readonly resizable?: boolean`

Whether it can be resized. Default `true`.

#### `readonly snap?: boolean`

Whether dragging it to an edge of the bounds snaps it. Default `false`.

#### `readonly dragToRestore?: boolean`

Whether dragging it by the title bar while maximized restores it. Default: the value of `snap`.

#### `readonly data: Data`

Attached to the managed window.
