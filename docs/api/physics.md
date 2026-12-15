# `physics`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`ParticleSystem`](#particlesystem) | classe | Particles with velocity, gravity, friction, bounce off the bounds, lifetime and forces from points (attract, repel). Built for a drawing loop: `particles` is a plain array you read every frame, nothing here is reactive. |
| [`TParticle`](#tparticle) | tipo | A moving point: position and velocity in pixels and pixels per second, a size for drawing and collisions, and an optional lifetime. |
| [`TParticleSeed`](#tparticleseed) | tipo | What to give `ParticleSystem.add`; everything but the position has a default. |
| [`TParticleSystemOptions`](#tparticlesystemoptions) | tipo | Options of a `ParticleSystem`. |
| [`TBurstOptions`](#tburstoptions) | tipo | Options of `ParticleSystem.burst`. |
| [`PhysicsUtils`](#physicsutils) | classe | Pure helpers of the physics module (forces and falloff), without particles or time. |

---

## `ParticleSystem`

classe · [src/physics/model.ts:15](../../src/physics/model.ts#L15)

Particles with velocity, gravity, friction, bounce off the bounds, lifetime and forces from points (attract, repel).
Built for a drawing loop: `particles` is a plain array you read every frame, nothing here is reactive.

```ts
class ParticleSystem
```

**Exemplo**

```ts
const system = new ParticleSystem({ bounds: { width: 800, height: 600 }, gravity: { x: 0, y: 600 } })
system.burst({ x: 400, y: 300 }, { count: 30, speed: [100, 400], life: 2 })
system.step(1 / 60)
```

### Construtor

#### `constructor(options: TParticleSystemOptions = {})`

### Propriedades

#### `readonly particles: TParticle[]`

The living particles, oldest first.

#### `gravity: TPoint`

Constant acceleration in px/s².

#### `friction: number`

Share of the speed lost per second, from `0` to `1`; anything above `1` counts as `1`, which stops every particle at each step.

#### `restitution: number`

Share of the speed kept after hitting a bound.

#### `bounds: TSize | undefined`

Area the particles bounce in, if any.

#### `readonly capacity: number`

Most particles alive.

### Métodos

#### `add(seed: TParticleSeed): TParticle`

Adds a particle and returns it. Past the capacity the oldest one is dropped.

#### `burst(origin: TPoint, options: TBurstOptions): TParticle[]`

Adds `count` particles flying out of `origin` in random directions and speeds.

#### `attract(target: TPoint, strength: number, radius: number, seconds: number): void`

Pulls every particle toward `target` for this step (call before `step`, each frame). A negative `strength` repels.

#### `step(seconds: number): void`

Moves everything forward `seconds`: gravity, friction, motion, bounce and expiry. Long steps are split.

#### `clear(): void`

Removes every particle.

---

## `TParticle`

tipo · [src/physics/types.ts:5](../../src/physics/types.ts#L5)

A moving point: position and velocity in pixels and pixels per second, a size for drawing and collisions, and an optional lifetime.

```ts
type TParticle = { … }
```

### Propriedades

#### `x: number`

Horizontal position.

#### `y: number`

Vertical position.

#### `vx: number`

Horizontal velocity.

#### `vy: number`

Vertical velocity.

#### `radius: number`

Radius, used for the collision with the bounds.

#### `mass: number`

Mass: a heavier particle is pushed less by forces. Default `1`.

#### `life: number`

Seconds left to live; `Infinity` never expires.

#### `age: number`

Seconds since it was added.

#### `tag: number`

Free value the drawing code can use (a color index, a shape).

---

## `TParticleSeed`

tipo · [src/physics/types.ts:27](../../src/physics/types.ts#L27)

What to give `ParticleSystem.add`; everything but the position has a default.

```ts
type TParticleSeed = Partial<TParticle> & TPoint
```

---

## `TParticleSystemOptions`

tipo · [src/physics/types.ts:30](../../src/physics/types.ts#L30)

Options of a `ParticleSystem`.

```ts
type TParticleSystemOptions = { … }
```

### Propriedades

#### `readonly bounds?: TSize`

Area the particles bounce in. Without it they fly free.

#### `readonly gravity?: TPoint`

Constant acceleration in px/s² (`{ x: 0, y: 900 }` falls). Default none.

#### `readonly friction?: number`

Share of the speed lost per second, from `0` (none) to `1`; above `1` counts as `1` and stops every particle at each step. Default `0.5`.

#### `readonly restitution?: number`

Share of the speed kept after hitting a bound. Default `0.7`.

#### `readonly capacity?: number`

Most particles alive; adding past it drops the oldest. Default `600`.

#### `readonly maximumStep?: number`

Largest time step in seconds; a long frame is split so nothing tunnels through a wall. Default `1/30`.

---

## `TBurstOptions`

tipo · [src/physics/types.ts:46](../../src/physics/types.ts#L46)

Options of `ParticleSystem.burst`.

```ts
type TBurstOptions = { … }
```

### Propriedades

#### `readonly count: number`

How many particles.

#### `readonly speed: readonly [minimum: number, maximum: number]`

Speed range in px/s.

#### `readonly life?: number`

Lifetime in seconds. Default `Infinity`.

#### `readonly radius?: number`

Radius of each particle. Default `2`.

#### `readonly angle?: readonly [from: number, to: number]`

Angle range in radians (`0` points right). Default the full circle.

#### `readonly random?: { uniform(): number }`

Source of randomness; pass a seeded `Random` for the same burst every time.

---

## `PhysicsUtils`

classe · [src/physics/utils.ts:9](../../src/physics/utils.ts#L9)

Pure helpers of the physics module (forces and falloff), without particles or time.

```ts
class PhysicsUtils
```

**Exemplo**

```ts
PhysicsUtils.pull({ x: 0, y: 0 }, { x: 100, y: 0 }, 200, 150) // { x: 100, y: 0 }
```

### Estáticos

#### `static falloff(distance: number, radius: number): number`

`1` at the center, `0` at `radius` and beyond: how strongly a force reaches a point.

#### `static pull(from: TPoint, target: TPoint, strength: number, radius: number): TPoint`

Acceleration, in px/s², that pulls `from` toward `target` with `strength` at the target, fading to nothing at `radius`.
A negative `strength` pushes away.

#### `static damp(speed: number, friction: number, seconds: number): number`

Speed after `friction` (share lost per second) acted for `seconds`.
