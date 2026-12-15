# `headless/pan-zoom`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`PanZoom`](#panzoom) | classe | Where a piece of content (an image, a chart, a diagram) sits inside a viewport: offset and magnification, changed by dragging, the wheel or the keyboard. Zooming keeps the point under the cursor still. Points are in viewport coordinates (relative to the viewport element). |
| [`TView`](#tview) | tipo | Where the content is: its top-left corner in the viewport and its magnification (`transform: translate(x, y) scale(scale)` with origin at the corner). |
| [`TPanZoomOptions`](#tpanzoomoptions) | tipo | Options of a `PanZoom`. |
| [`PanZoomUtils`](#panzoomutils) | classe | Geometry of panning and zooming content inside a viewport. |

---

## `PanZoom`

classe · [src/headless/pan-zoom/model.ts:24](../../../src/headless/pan-zoom/model.ts#L24)

Where a piece of content (an image, a chart, a diagram) sits inside a viewport: offset and magnification, changed by dragging,
the wheel or the keyboard. Zooming keeps the point under the cursor still. Points are in viewport coordinates (relative to the viewport element).

Pointer: `startPan(point)`, `pan(point)`, `endPan()`. Zoom: `zoomAt(factor, point)`; the adapter turns the wheel into factors.
Keyboard: arrows pan, `+` and `-` zoom, `0` fits, `1` goes to the real size.

Anatomy: `parts.root()` on the viewport, `parts.content()` on the moving content (apply `transform` from `value()`).

```ts
class PanZoom extends Control<TView>
```

Estende [`Control`](control.md#control) — os membros herdados estão documentados lá.

**Exemplo**

```ts
const view = new PanZoom()
<div {...view.parts.root()} onKeyDown={view.keydown}><img style={{ transform: `translate(${view.value().x}px, ${view.value().y}px) scale(${view.value().scale})`, transformOrigin: '0 0' }} /></div>
```

### Construtor

#### `constructor(options: TPanZoomOptions = {})`

### Propriedades

#### `readonly minimumScale: number`

Smallest scale.

#### `readonly maximumScale: number`

Largest scale.

#### `readonly stepFactor: number`

Factor of one zoom step.

#### `readonly contentSize: Signal<TSize | undefined>`

The content size, kept by `fit` so keys can refit it.

#### `readonly viewportSize: Signal<TSize | undefined>`

The viewport size, kept by `fit`.

#### `readonly panning: Signal<boolean>`

True between `startPan` and `endPan`.

### Métodos

#### `startPan(point: TPoint): boolean`

Starts dragging the content from a viewport point.

#### `pan(point: TPoint): boolean`

Follows the pointer while panning; does nothing otherwise.

#### `endPan(): void`

Ends the pan.

#### `panBy(deltaX: number, deltaY: number): boolean`

Moves the content by a distance.

#### `zoomAt(factor: number, center: TPoint): boolean`

Multiplies the scale by `factor`, keeping the content point under `center` (a viewport point) still.

#### `fit(content: TSize, viewport: TSize): boolean`

Records the sizes and shows all the content, centered.

#### `actualSize(): boolean`

Real size, centered on the viewport when its size is known.

#### `parts.root(): TAttributes`

#### `parts.content(): TAttributes`

---

## `TView`

tipo · [src/headless/pan-zoom/types.ts:4](../../../src/headless/pan-zoom/types.ts#L4)

Where the content is: its top-left corner in the viewport and its magnification (`transform: translate(x, y) scale(scale)` with origin at the corner).

```ts
type TView = { … }
```

### Propriedades

#### `readonly x: number`

Horizontal offset of the content's corner.

#### `readonly y: number`

Vertical offset of the content's corner.

#### `readonly scale: number`

Magnification, `1` is the real size.

---

## `TPanZoomOptions`

tipo · [src/headless/pan-zoom/types.ts:14](../../../src/headless/pan-zoom/types.ts#L14)

Options of a `PanZoom`.

```ts
type TPanZoomOptions = TControlOptions<TView> & {
	/** Smallest scale. Default `0.05`. */
	readonly minimumScale?: number;
	/** Largest scale. Default `20`. */
	readonly maximumScale?: number;
	/** Factor of one zoom step (keys and buttons). Default `1.25`. */
	readonly stepFactor?: number;
}
```

---

## `PanZoomUtils`

classe · [src/headless/pan-zoom/utils.ts:6](../../../src/headless/pan-zoom/utils.ts#L6)

Geometry of panning and zooming content inside a viewport.

```ts
class PanZoomUtils
```

### Estáticos

#### `static zoomAt(view: TView, factor: number, center: TPoint, minimumScale: number, maximumScale: number): TView`

The view after multiplying the scale by `factor` (kept between the limits) so the point under `center` stays under it.

#### `static fit(content: TSize, viewport: TSize, minimumScale: number, maximumScale: number, limit = false): TView`

The view that shows all of `content` inside `viewport`, centered, never larger than the real size when `limit` is set.

#### `static contentPoint(view: TView, point: TPoint): TPoint`

The point of the content (in its own units) that is under a viewport point.
