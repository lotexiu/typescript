import { TPoint } from '@ts/geometry/path/types';
import { PHYSICS_DEFAULTS } from './declarations';

/**
 * Pure helpers of the physics module (forces and falloff), without particles or time.
 * @example
 * PhysicsUtils.pull({ x: 0, y: 0 }, { x: 100, y: 0 }, 200, 150) // { x: 100, y: 0 }
 */
class PhysicsUtils {
	/** `1` at the center, `0` at `radius` and beyond: how strongly a force reaches a point. */
	static falloff(distance: number, radius: number): number {
		return distance >= radius ? 0 : 1 - distance / radius;
	}

	/**
	 * Acceleration, in px/s², that pulls `from` toward `target` with `strength` at the target, fading to nothing at `radius`.
	 * A negative `strength` pushes away.
	 */
	static pull(from: TPoint, target: TPoint, strength: number, radius: number): TPoint {
		const deltaX = target.x - from.x;
		const deltaY = target.y - from.y;
		const distance = Math.max(Math.hypot(deltaX, deltaY), PHYSICS_DEFAULTS.MINIMUM_DISTANCE);
		const magnitude = strength * PhysicsUtils.falloff(distance, radius);
		return { x: (deltaX / distance) * magnitude, y: (deltaY / distance) * magnitude };
	}

	/** Speed after `friction` (share lost per second) acted for `seconds`. */
	static damp(speed: number, friction: number, seconds: number): number {
		return speed * Math.pow(1 - Math.min(Math.max(friction, 0), 1), seconds);
	}
}

export { PhysicsUtils };
