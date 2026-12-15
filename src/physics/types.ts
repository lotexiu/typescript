import { TPoint } from '@ts/geometry/path/types';
import { TSize } from '@ts/headless/position/types';

/** A moving point: position and velocity in pixels and pixels per second, a size for drawing and collisions, and an optional lifetime. */
type TParticle = {
	/** Horizontal position. */
	x: number;
	/** Vertical position. */
	y: number;
	/** Horizontal velocity. */
	vx: number;
	/** Vertical velocity. */
	vy: number;
	/** Radius, used for the collision with the bounds. */
	radius: number;
	/** Mass: a heavier particle is pushed less by forces. Default `1`. */
	mass: number;
	/** Seconds left to live; `Infinity` never expires. */
	life: number;
	/** Seconds since it was added. */
	age: number;
	/** Free value the drawing code can use (a color index, a shape). */
	tag: number;
};

/** What to give `ParticleSystem.add`; everything but the position has a default. */
type TParticleSeed = Partial<TParticle> & TPoint;

/** Options of a `ParticleSystem`. */
type TParticleSystemOptions = {
	/** Area the particles bounce in. Without it they fly free. */
	readonly bounds?: TSize;
	/** Constant acceleration in px/s² (`{ x: 0, y: 900 }` falls). Default none. */
	readonly gravity?: TPoint;
	/** Share of the speed lost per second, from `0` (none) to `1`; above `1` counts as `1` and stops every particle at each step. Default `0.5`. */
	readonly friction?: number;
	/** Share of the speed kept after hitting a bound. Default `0.7`. */
	readonly restitution?: number;
	/** Most particles alive; adding past it drops the oldest. Default `600`. */
	readonly capacity?: number;
	/** Largest time step in seconds; a long frame is split so nothing tunnels through a wall. Default `1/30`. */
	readonly maximumStep?: number;
};

/** Options of `ParticleSystem.burst`. */
type TBurstOptions = {
	/** How many particles. */
	readonly count: number;
	/** Speed range in px/s. */
	readonly speed: readonly [minimum: number, maximum: number];
	/** Lifetime in seconds. Default `Infinity`. */
	readonly life?: number;
	/** Radius of each particle. Default `2`. */
	readonly radius?: number;
	/** Angle range in radians (`0` points right). Default the full circle. */
	readonly angle?: readonly [from: number, to: number];
	/** Source of randomness; pass a seeded `Random` for the same burst every time. */
	readonly random?: { uniform(): number };
};

export type { TParticle, TParticleSeed, TParticleSystemOptions, TBurstOptions };
