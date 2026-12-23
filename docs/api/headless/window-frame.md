# `headless/window-frame`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`WindowFrame`](#windowframe) | classe | The geometry of a window: where it is, moved and resized by a pointer (or the arrow keys), kept inside optional bounds, and whether it is in its place, maximized or minimized. The value is the rectangle in its place; `frame` is the rectangle to draw (the bounds while maximized, half or a quarter of them while snapped). Restoring goes back to the value, as in desktop window managers. |
| [`TWindowState`](#twindowstate) | tipo | Where a window is: in its place, filling its bounds, or hidden in the taskbar. |
| [`TResizeDirection`](#tresizedirection) | tipo | The edge or corner a resize drags (`n` top, `se` bottom right...). |
| [`TWindowGesture`](#twindowgesture) | tipo | What the pointer is doing to the window. |
| [`TWindowLimits`](#twindowlimits) | tipo | What keeps a window where it may be and how small it may get. |
| [`TWindowFrameOptions`](#twindowframeoptions) | tipo | Options of a `WindowFrame`. The value is the window's rectangle while it is in its place. |
| [`WindowFrameUtils`](#windowframeutils) | classe | Geometry of moving and resizing a window, with no DOM. |

---

## `WindowFrame`

classe · [src/headless/window-frame/model.ts:35](../../../src/headless/window-frame/model.ts#L35)

The geometry of a window: where it is, moved and resized by a pointer (or the arrow keys), kept inside optional bounds,
and whether it is in its place, maximized or minimized. The value is the rectangle in its place; `frame` is the rectangle
to draw (the bounds while maximized, half or a quarter of them while snapped). Restoring goes back to the value, as in desktop
window managers.

Pointer: `startGesture('move' | 'se' | ..., pointer)` on the title bar or an edge handle, then `pointerMove` and `pointerUp`.
Keyboard: arrows move by `step`, Ctrl plus arrows resize, Shift multiplies the distance.

Snapping: `place('left')` fills a zone of the bounds and follows them when they change; `placeByKey` does it from arrow keys of a
shortcut of yours. With `snap: true`, dragging the window to an edge does it too: draw `dropRect` as the preview. Moving or resizing
a snapped window takes it out of the zone.

Anatomy: `parts.root()` on the window, `parts.titlebar()` on the bar that moves it, `parts.title()` on its text and
`parts.handle(direction)` on each edge or corner that resizes it.

```ts
class WindowFrame extends Control<TRect>
```

Estende [`Control`](control.md#control) — os membros herdados estão documentados lá.

**Exemplo**

```ts
const notes = new WindowFrame({ value: { x: 80, y: 60, width: 420, height: 300 }, bounds: viewport })
<header {...notes.parts.titlebar()} onPointerDown={(event) => notes.startGesture('move', { x: event.clientX, y: event.clientY })} />
```

### Construtor

#### `constructor(options: TWindowFrameOptions = {})`

### Propriedades

#### `readonly bounds: TReactive<TRect | undefined>`

Area the window must stay inside.

#### `readonly minimum: TSize`

Smallest size.

#### `readonly resizable: boolean`

Whether it can be resized.

#### `readonly step: number`

Distance of one arrow key press.

#### `readonly state: Signal<TWindowState>`

`normal`, `maximized` or `minimized`.

#### `readonly gesture: Signal<TWindowGesture | undefined>`

What the pointer is doing to the window right now.

#### `readonly zone: Signal<TSnapZone | undefined>`

The zone of the bounds it is snapped to, if any. `maximize` keeps it, so restoring goes back to the zone; `place('maximized')` leaves it.

#### `readonly placement: Computed<TWindowPlacement | undefined>`

How it is drawn away from its place: `maximized`, a zone, or `undefined` when it is in its place.

#### `readonly dropPlacement: Signal<TWindowPlacement | undefined>`

What releasing the pointer now would do, while a window with `snap` is dragged.

#### `readonly dropRect: Computed<TRect | undefined>`

The rectangle of `dropPlacement`, to draw as a preview.

#### `readonly frame: Computed<TRect>`

The rectangle to draw: the bounds while maximized, the zone while snapped, otherwise the value.

#### `readonly titleId: string`

Id of the title element (`aria-labelledby`).

### Métodos

#### `startGesture(gesture: TWindowGesture, pointer: TPoint): boolean`

Starts moving or resizing from a pointer position. Returns whether it started (not when minimized, resizing a
fixed window, or maximized without `dragToRestore`).

#### `pointerMove(pointer: TPoint): boolean`

Follows the pointer while a gesture is going; does nothing otherwise.

#### `pointerUp(): void`

Ends the gesture, snapping the window when it was dragged to an edge (`snap`).

#### `pointerCancel(): void`

Ends the gesture where the window is, without snapping (the pointer was cancelled or lost).

#### `place(placement: TWindowPlacement): boolean`

Maximizes it or snaps it to a zone of the bounds; its value stays as the place to go back to. Returns whether it did
(zones need bounds and a resizable window). A placement replaces the one before, so restoring after `place('maximized')` goes to its
place even when it was snapped; use `maximize` to go back to the zone instead.

#### `placeByKey(key: string): boolean`

What an arrow key does in desktop window managers, for a shortcut such as Alt plus arrows: sides snap to halves, up and down go to
quarters, up maximizes, the opposite arrow restores and down minimizes. Returns whether the window changed.

#### `maximize(): boolean`

Fills the bounds, remembering the zone it was snapped to.

#### `minimize(): boolean`

Hides it in the taskbar, remembering whether it was maximized.

#### `restore(): boolean`

Goes back: from minimized to what it was, from maximized to its zone or its place, from a zone to its place.

#### `toggleMaximize(): boolean`

Maximizes, or restores when already maximized.

#### `parts.root(): TAttributes`

#### `parts.titlebar(): TAttributes`

#### `parts.title(): TAttributes`

#### `parts.handle(direction: string): TAttributes`

---

## `TWindowState`

tipo · [src/headless/window-frame/types.ts:6](../../../src/headless/window-frame/types.ts#L6)

Where a window is: in its place, filling its bounds, or hidden in the taskbar.

```ts
type TWindowState = 'normal' | 'maximized' | 'minimized'
```

---

## `TResizeDirection`

tipo · [src/headless/window-frame/types.ts:9](../../../src/headless/window-frame/types.ts#L9)

The edge or corner a resize drags (`n` top, `se` bottom right...).

```ts
type TResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'
```

---

## `TWindowGesture`

tipo · [src/headless/window-frame/types.ts:12](../../../src/headless/window-frame/types.ts#L12)

What the pointer is doing to the window.

```ts
type TWindowGesture = 'move' | TResizeDirection
```

---

## `TWindowLimits`

tipo · [src/headless/window-frame/types.ts:15](../../../src/headless/window-frame/types.ts#L15)

What keeps a window where it may be and how small it may get.

```ts
type TWindowLimits = { … }
```

### Propriedades

#### `readonly bounds: TRect | undefined`

Area the window must stay inside; `undefined` leaves it free.

#### `readonly minimum: TSize`

Smallest size the window may be resized to.

---

## `TWindowFrameOptions`

tipo · [src/headless/window-frame/types.ts:23](../../../src/headless/window-frame/types.ts#L23)

Options of a `WindowFrame`. The value is the window's rectangle while it is in its place.

```ts
type TWindowFrameOptions = TControlOptions<TRect> & {
	/** Area the window must stay inside (usually the viewport minus the taskbar). Static or reactive. */
	readonly bounds?: TMaybeReactive<TRect | undefined>;
	/** Smallest size. Default `160` by `96`. */
	readonly minimum?: TSize;
	/** Starting state. Default `normal`. */
	readonly state?: TWindowState;
	/** Whether it can be resized. Default `true`. */
	readonly resizable?: boolean;
	/** Distance of one arrow key press. Default `16`. */
	readonly step?: number;
	/**
	 * Whether dragging the window to an edge of the bounds snaps it on release (see `dropPlacement`). Default `false`.
	 * `place` and `placeByKey` work either way.
	 */
	readonly snap?: boolean;
	/** Whether dragging the title bar of a maximized window brings it back to its size under the pointer. Default: the value of `snap`. */
	readonly dragToRestore?: boolean;
}
```

---

## `WindowFrameUtils`

classe · [src/headless/window-frame/utils.ts:7](../../../src/headless/window-frame/utils.ts#L7)

Geometry of moving and resizing a window, with no DOM.

```ts
class WindowFrameUtils
```

### Estáticos

#### `static fit(rect: TRect, limits: TWindowLimits): TRect`

Keeps a rectangle inside the bounds and no smaller than the minimum (the minimum wins when the bounds are smaller).

#### `static move(start: TRect, delta: TPoint, limits: TWindowLimits): TRect`

The rectangle moved by a pointer distance, kept inside the bounds.

#### `static resize(start: TRect, direction: TResizeDirection, delta: TPoint, limits: TWindowLimits): TRect`

The rectangle after dragging an edge or corner by a pointer distance; the opposite edges stay still and the minimum size holds.
