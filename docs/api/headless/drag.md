# `headless/drag`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`Drag`](#drag) | classe | The position of an element moved by a pointer (a window, a floating panel, a card), kept inside optional bounds. The value is the element's top-left corner; the pointer enters as viewport coordinates, like `Slider` takes offsets. |
| [`TDragAxis`](#tdragaxis) | tipo | Which axes the element may move along. |
| [`TDragLimits`](#tdraglimits) | tipo | What keeps a dragged element where it may be. |
| [`TDragOptions`](#tdragoptions) | tipo | Options of a `Drag`. The value is the element's top-left corner. |
| [`DragUtils`](#dragutils) | classe | Geometry of dragging an element with a pointer, with no DOM. |

---

## `Drag`

classe · [src/headless/drag/model.ts:25](../../../src/headless/drag/model.ts#L25)

The position of an element moved by a pointer (a window, a floating panel, a card), kept inside optional bounds.
The value is the element's top-left corner; the pointer enters as viewport coordinates, like `Slider` takes offsets.

Pointer: `pointerDown` with the pointer position grabs the element where it was touched, `pointerMove` follows it,
`pointerUp` lets go. Keyboard: arrows move by `step` (Shift by `largeStep`).

Anatomy: `parts.root()` on the element that moves (focusable, `data-dragging` while held).

```ts
class Drag extends Control<TPoint>
```

Estende [`Control`](control.md#control) — os membros herdados estão documentados lá.

**Exemplo**

```ts
const windowFrame = new Drag({ bounds: { x: 0, y: 0, width: 1280, height: 720 }, size: { width: 300, height: 200 } })
<div {...windowFrame.parts.root()} onKeyDown={windowFrame.keydown} style={{ transform: `translate(${windowFrame.value().x}px, ${windowFrame.value().y}px)` }} />
```

### Construtor

#### `constructor(options: TDragOptions = {})`

### Propriedades

#### `readonly bounds: TReactive<TRect | undefined>`

Area the element must stay inside.

#### `readonly size: Signal<TSize>`

Size of the dragged element; adapters update it when a drag starts.

#### `readonly axis: TDragAxis`

Axes the element may move along.

#### `readonly step: number`

Distance of one arrow key press.

#### `readonly largeStep: number`

Distance of Shift plus an arrow key.

#### `readonly dragging: Signal<boolean>`

True between `pointerDown` and `pointerUp`.

### Métodos

#### `pointerDown(pointer: TPoint): boolean`

Grabs the element at a pointer position. Returns whether the drag started.

#### `pointerMove(pointer: TPoint): boolean`

Follows the pointer while dragging; does nothing otherwise.

#### `pointerUp(): void`

Lets go.

#### `moveBy(deltaX: number, deltaY: number): boolean`

Moves the element by a distance.

#### `parts.root(): TAttributes`

---

## `TDragAxis`

tipo · [src/headless/drag/types.ts:7](../../../src/headless/drag/types.ts#L7)

Which axes the element may move along.

```ts
type TDragAxis = 'both' | 'horizontal' | 'vertical'
```

---

## `TDragLimits`

tipo · [src/headless/drag/types.ts:10](../../../src/headless/drag/types.ts#L10)

What keeps a dragged element where it may be.

```ts
type TDragLimits = { … }
```

### Propriedades

#### `readonly bounds: TRect | undefined`

Area the element must stay inside; `undefined` leaves it free.

#### `readonly size: TSize`

Size of the dragged element, so its far edges also stay inside `bounds`.

#### `readonly axis: TDragAxis`

Axes allowed.

---

## `TDragOptions`

tipo · [src/headless/drag/types.ts:20](../../../src/headless/drag/types.ts#L20)

Options of a `Drag`. The value is the element's top-left corner.

```ts
type TDragOptions = TControlOptions<TPoint> & {
	/** Area the element must stay inside (usually the viewport or a container). Static or reactive. */
	readonly bounds?: TMaybeReactive<TRect | undefined>;
	/** Size of the dragged element. Adapters measure it when a drag starts; set it here when it is known. */
	readonly size?: TSize;
	/** Default `both`. */
	readonly axis?: TDragAxis;
	/** Distance of one arrow key press. Default `10`. */
	readonly step?: number;
	/** Distance of Shift plus an arrow key. Default `step * 10`. */
	readonly largeStep?: number;
}
```

---

## `DragUtils`

classe · [src/headless/drag/utils.ts:5](../../../src/headless/drag/utils.ts#L5)

Geometry of dragging an element with a pointer, with no DOM.

```ts
class DragUtils
```

### Estáticos

#### `static clamp(value: number, minimum: number, maximum: number): number`

Keeps `value` between `minimum` and `maximum`; when the range is inverted (element larger than the area) the minimum wins.

#### `static grabOffset(pointer: TPoint, position: TPoint): TPoint`

Distance from the element's corner to the pointer when the drag starts.

#### `static follow(pointer: TPoint, grabOffset: TPoint): TPoint`

Where the element's corner is when the pointer is at `pointer` and was grabbed at `grabOffset`.

#### `static constrain(next: TPoint, current: TPoint, limits: TDragLimits): TPoint`

Applies the axis lock to `next` (the locked axis keeps `current`) and then the bounds, using the element's size.
