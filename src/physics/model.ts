import { TPoint } from '@ts/geometry/path/types';
import { TSize } from '@ts/headless/position/types';
import { PHYSICS_DEFAULTS } from './declarations';
import { TBurstOptions, TParticle, TParticleSeed, TParticleSystemOptions } from './types';
import { PhysicsUtils } from './utils';

/**
 * Particles with velocity, gravity, friction, bounce off the bounds, lifetime and forces from points (attract, repel).
 * Built for a drawing loop: `particles` is a plain array you read every frame, nothing here is reactive.
 * @example
 * const system = new ParticleSystem({ bounds: { width: 800, height: 600 }, gravity: { x: 0, y: 600 } })
 * system.burst({ x: 400, y: 300 }, { count: 30, speed: [100, 400], life: 2 })
 * system.step(1 / 60)
 */
class ParticleSystem {
	/** The living particles, oldest first. */
	readonly particles: TParticle[] = [];
	/** Constant acceleration in px/s². */
	gravity: TPoint;
	/** Share of the speed lost per second, from `0` to `1`; anything above `1` counts as `1`, which stops every particle at each step. */
	friction: number;
	/** Share of the speed kept after hitting a bound. */
	restitution: number;
	/** Area the particles bounce in, if any. */
	bounds: TSize | undefined;
	/** Most particles alive. */
	readonly capacity: number;
	readonly #maximumStep: number;

	constructor(options: TParticleSystemOptions = {}) {
		this.bounds = options.bounds;
		this.gravity = options.gravity ?? { x: 0, y: 0 };
		this.friction = options.friction ?? PHYSICS_DEFAULTS.FRICTION;
		this.restitution = options.restitution ?? PHYSICS_DEFAULTS.RESTITUTION;
		this.capacity = Math.max(1, Math.floor(options.capacity ?? PHYSICS_DEFAULTS.MAX_PARTICLES));
		this.#maximumStep = options.maximumStep ?? PHYSICS_DEFAULTS.MAX_STEP;
	}

	/** Adds a particle and returns it. Past the capacity the oldest one is dropped. */
	add(seed: TParticleSeed): TParticle {
		const particle: TParticle = { vx: 0, vy: 0, radius: 2, mass: 1, life: Infinity, age: 0, tag: 0, ...seed };
		this.particles.push(particle);
		if (this.particles.length > this.capacity) this.particles.shift();
		return particle;
	}

	/** Adds `count` particles flying out of `origin` in random directions and speeds. */
	burst(origin: TPoint, options: TBurstOptions): TParticle[] {
		const { count, speed, life = Infinity, radius = 2, angle = [0, PHYSICS_DEFAULTS.FULL_TURN], random = Math } = options;
		const draw = 'uniform' in random ? () => random.uniform() : () => (random as Math).random();
		return Array.from({ length: count }, () => {
			const direction = angle[0] + draw() * (angle[1] - angle[0]);
			const magnitude = speed[0] + draw() * (speed[1] - speed[0]);
			return this.add({ x: origin.x, y: origin.y, vx: Math.cos(direction) * magnitude, vy: Math.sin(direction) * magnitude, life, radius });
		});
	}

	/** Pulls every particle toward `target` for this step (call before `step`, each frame). A negative `strength` repels. */
	attract(target: TPoint, strength: number, radius: number, seconds: number): void {
		const { MINIMUM_DISTANCE } = PHYSICS_DEFAULTS;
		const radiusSquared = radius * radius;
		for (const particle of this.particles) {
			const deltaX = target.x - particle.x;
			const deltaY = target.y - particle.y;
			const distanceSquared = deltaX * deltaX + deltaY * deltaY;
			if (distanceSquared >= radiusSquared) continue;
			const distance = Math.max(Math.sqrt(distanceSquared), MINIMUM_DISTANCE);
			const scale = (strength * (1 - distance / radius) * seconds) / (distance * particle.mass);
			particle.vx += deltaX * scale;
			particle.vy += deltaY * scale;
		}
	}

	/** Moves everything forward `seconds`: gravity, friction, motion, bounce and expiry. Long steps are split. */
	step(seconds: number): void {
		let remaining = seconds;
		while (remaining > 0) {
			const slice = Math.min(remaining, this.#maximumStep);
			this.#advance(slice);
			remaining -= slice;
		}
	}

	/** Removes every particle. */
	clear(): void {
		this.particles.length = 0;
	}

	#advance(seconds: number): void {
		const keep = PhysicsUtils.damp(1, this.friction, seconds);
		const pushX = this.gravity.x * seconds;
		const pushY = this.gravity.y * seconds;
		const { particles } = this;
		let alive = 0;
		for (let index = 0; index < particles.length; index++) {
			const particle = particles[index];
			particle.vx = (particle.vx + pushX) * keep;
			particle.vy = (particle.vy + pushY) * keep;
			particle.x += particle.vx * seconds;
			particle.y += particle.vy * seconds;
			particle.age += seconds;
			particle.life -= seconds;
			if (particle.life <= 0) continue;
			if (this.bounds !== undefined) this.#bounce(particle, this.bounds);
			particles[alive++] = particle;
		}
		particles.length = alive;
	}

	#bounce(particle: TParticle, bounds: TSize): void {
		const { radius } = particle;
		if (particle.x < radius) [particle.x, particle.vx] = [radius, Math.abs(particle.vx) * this.restitution];
		else if (particle.x > bounds.width - radius) [particle.x, particle.vx] = [bounds.width - radius, -Math.abs(particle.vx) * this.restitution];
		if (particle.y < radius) [particle.y, particle.vy] = [radius, Math.abs(particle.vy) * this.restitution];
		else if (particle.y > bounds.height - radius) [particle.y, particle.vy] = [bounds.height - radius, -Math.abs(particle.vy) * this.restitution];
	}
}

export { ParticleSystem };
