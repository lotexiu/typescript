# `motion/loop`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`FrameLoop`](#frameloop) | classe | A drawing loop for animations and simulations: one `draw` per frame with the elapsed time, an optional cap on frames per second, a clamp on long pauses, an on/off switch for animations and a periodic report of what drawing costs. It touches no DOM, so it runs the same on the main thread and inside a Web Worker. |
| [`TFrameLoopFrame`](#tframeloopframe) | tipo | What `FrameLoop` hands to `draw` each frame. |
| [`TFrameCostReport`](#tframecostreport) | tipo | How much a loop costs, averaged over one report interval. |
| [`TFrameLoopOptions`](#tframeloopoptions) | tipo | Options of `FrameLoop`. |

---

## `FrameLoop`

classe · [src/motion/loop/model.ts:16](../../../src/motion/loop/model.ts#L16)

A drawing loop for animations and simulations: one `draw` per frame with the elapsed time, an optional cap on frames per second, a
clamp on long pauses, an on/off switch for animations and a periodic report of what drawing costs. It touches no DOM, so it runs the same
on the main thread and inside a Web Worker.

```ts
class FrameLoop
```

**Exemplo**

```ts
const loop = new FrameLoop({ draw: ({ seconds, deltaSeconds }) => render(seconds, deltaSeconds), framesPerSecond: 30, report: console.log })
loop.start()
loop.setAnimated(false) // keeps the last frame; redraw() draws one more
loop.setFramesPerSecond(60) // changes the cap while running
```

### Construtor

#### `constructor(options: TFrameLoopOptions)`

### Propriedades

#### `get animated(): boolean`

Whether the loop keeps drawing by itself.

#### `get running(): boolean`

Whether `start` was called and `stop` was not.

### Métodos

#### `start(): void`

Starts the loop: the first draw comes on the next frame. Does nothing if it is already running.

#### `stop(): void`

Stops the loop and cancels the frame it was waiting for.

#### `setAnimated(value: boolean): void`

Turns continuous drawing on or off. Turning it on resumes the loop; turning it off lets the pending frame be the last.

#### `setFramesPerSecond(value: number | undefined): void`

Changes the cap on draws per second, also while running; `undefined` or `Infinity` draws every frame the scheduler gives, `0` pauses. The time spent paused does not count in `seconds`.

#### `redraw(): void`

Asks for one more draw on the next frame, for when something changed and the loop is not animated, is paused or has a low cap.

---

## `TFrameLoopFrame`

tipo · [src/motion/loop/types.ts:4](../../../src/motion/loop/types.ts#L4)

What `FrameLoop` hands to `draw` each frame.

```ts
type TFrameLoopFrame = { … }
```

### Propriedades

#### `readonly now: number`

The scheduler's clock, in milliseconds.

#### `readonly seconds: number`

Seconds since the loop started.

#### `readonly deltaSeconds: number`

Seconds since the previous draw, never above `maximumDeltaSeconds` (a hidden tab must not teleport the simulation).

---

## `TFrameCostReport`

tipo · [src/motion/loop/types.ts:14](../../../src/motion/loop/types.ts#L14)

How much a loop costs, averaged over one report interval.

```ts
type TFrameCostReport = { … }
```

### Propriedades

#### `readonly milliseconds: number`

Average time `draw` took, in milliseconds.

#### `readonly framesPerSecond: number`

Draws per second in the interval.

---

## `TFrameLoopOptions`

tipo · [src/motion/loop/types.ts:22](../../../src/motion/loop/types.ts#L22)

Options of `FrameLoop`.

```ts
type TFrameLoopOptions = { … }
```

### Propriedades

#### `readonly draw: (frame: TFrameLoopFrame) => void`

Called for every frame that is drawn.

#### `readonly framesPerSecond?: number`

Cap on draws per second, met on average even when the screen's rate is not a multiple of it. Default: every frame the scheduler gives. `0` pauses after the first draw, keeping the last one. Change it later with `setFramesPerSecond`.

#### `readonly animated?: boolean`

Whether the loop keeps going; when `false` it draws once per `redraw()`. Default `true`.

#### `readonly maximumDeltaSeconds?: number`

Largest `deltaSeconds` passed to `draw`. Default `0.05`.

#### `readonly schedule?: TFrameScheduler`

Where frames come from. Default `FrameUtils.schedule` (works in workers too).

#### `readonly now?: () => number`

Clock used to time `draw`, in milliseconds. Default `FrameUtils.now`.

#### `readonly report?: (report: TFrameCostReport) => void`

Receives the cost of the loop every `reportIntervalMilliseconds`.

#### `readonly reportIntervalMilliseconds?: number`

How often `report` is called. Default `500`.
