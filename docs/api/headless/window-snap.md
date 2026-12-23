# `headless/window-snap`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`TSnapZone`](#tsnapzone) | tipo | The half or quarter of the bounds a snapped window fills. |
| [`TWindowPlacement`](#twindowplacement) | tipo | Where a window is drawn when it is not in its place: filling the bounds, or one zone of them. |
| [`TWindowPlacementStep`](#twindowplacementstep) | tipo | What an arrow key does to a window: a placement, going back to its place, or minimizing. |
| [`WindowSnapUtils`](#windowsnaputils) | classe | The geometry of snapping a window to halves and quarters of an area, with no DOM. `WindowFrame` uses it; call it directly for a layout of your own. |

---

## `TSnapZone`

tipo · [src/headless/window-snap/types.ts:2](../../../src/headless/window-snap/types.ts#L2)

The half or quarter of the bounds a snapped window fills.

```ts
type TSnapZone = 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
```

---

## `TWindowPlacement`

tipo · [src/headless/window-snap/types.ts:5](../../../src/headless/window-snap/types.ts#L5)

Where a window is drawn when it is not in its place: filling the bounds, or one zone of them.

```ts
type TWindowPlacement = 'maximized' | TSnapZone
```

---

## `TWindowPlacementStep`

tipo · [src/headless/window-snap/types.ts:8](../../../src/headless/window-snap/types.ts#L8)

What an arrow key does to a window: a placement, going back to its place, or minimizing.

```ts
type TWindowPlacementStep = TWindowPlacement | 'restored' | 'minimized'
```

---

## `WindowSnapUtils`

classe · [src/headless/window-snap/utils.ts:7](../../../src/headless/window-snap/utils.ts#L7)

The geometry of snapping a window to halves and quarters of an area, with no DOM. `WindowFrame` uses it; call it directly for a layout of your own.

```ts
class WindowSnapUtils
```

### Estáticos

#### `static rect(placement: TWindowPlacement, area: TRect): TRect`

The rectangle a placement fills. Opposite zones share the exact edge, so odd sizes leave no gap.

#### `static placementAt(pointer: TPoint, area: TRect): TWindowPlacement | undefined`

The placement a window dropped at `pointer` takes: the sides give halves, the ends of the sides give quarters, the top maximizes,
and anywhere else (the bottom included) gives `undefined`.

#### `static step(current: TWindowPlacement | undefined, key: string): TWindowPlacementStep | undefined`

What an arrow key does to a window in `current` (`undefined` when it is in its place). `undefined` when the key changes nothing.
