import { Random } from '../../random/model';
import { PathBuilder } from '../path/model';
import type { TPoint } from '../path/types';
import type { TRect } from '../../headless/position/types';
import { SKETCH_DEFAULTS } from './declarations';
import type { TSketchOptions } from './types';

/**
 * SVG paths that look drawn by hand: lines that wobble and run a little past the corners. Deterministic for a seed, so a few
 * seeds give a few drawings of the same shape; showing them in turns makes the "line boil" of hand-drawn animation.
 * @example
 * const frames = SketchUtils.variants(3, { seed: 7 }, (options) => SketchUtils.rectangle({ x: 4, y: 4, width: 200, height: 120 }, options))
 */
class SketchUtils {
	/** A wobbly open stroke from `from` to `to`. */
	static line(from: TPoint, to: TPoint, options: TSketchOptions = {}): string {
		return PathBuilder.curve(SketchUtils.#points(from, to, options, SketchUtils.#random(options), options.overshoot ?? SKETCH_DEFAULTS.OVERSHOOT));
	}

	/** The four sides of `rectangle`, each drawn as its own stroke. */
	static rectangle(rectangle: TRect, options: TSketchOptions = {}): string {
		const random = SketchUtils.#random(options);
		const overshoot = options.overshoot ?? SKETCH_DEFAULTS.OVERSHOOT;
		return SketchUtils.#sides(rectangle)
			.map(([from, to]) => PathBuilder.curve(SketchUtils.#points(from, to, options, random, overshoot)))
			.join('');
	}

	/** A closed wobbly shape over `rectangle`, to fill behind the strokes (or to look like torn paper). */
	static shape(rectangle: TRect, options: TSketchOptions = {}): string {
		const random = SketchUtils.#random(options);
		const points = SketchUtils.#sides(rectangle).flatMap(([from, to]) => SketchUtils.#points(from, to, options, random, 0).slice(0, -1));
		return `${PathBuilder.polygon(points, true)}`;
	}

	/** `count` drawings of the same thing: `draw` is called with the options and a different seed each time. */
	static variants(count: number, options: TSketchOptions, draw: (options: TSketchOptions) => string): string[] {
		const seed = options.seed ?? SKETCH_DEFAULTS.SEED;
		return Array.from({ length: Math.max(0, Math.floor(count)) }, (unused, index) => draw({ ...options, seed: `${seed}:${index}` }));
	}

	static #random(options: TSketchOptions): Random {
		return new Random(options.seed ?? SKETCH_DEFAULTS.SEED);
	}

	static #sides({ x, y, width, height }: TRect): [TPoint, TPoint][] {
		const topLeft = { x, y };
		const topRight = { x: x + width, y };
		const bottomRight = { x: x + width, y: y + height };
		const bottomLeft = { x, y: y + height };
		return [
			[topLeft, topRight],
			[topRight, bottomRight],
			[bottomRight, bottomLeft],
			[bottomLeft, topLeft],
		];
	}

	static #points(from: TPoint, to: TPoint, options: TSketchOptions, random: Random, overshoot: number): TPoint[] {
		const jitter = options.jitter ?? SKETCH_DEFAULTS.JITTER;
		const segmentLength = Math.max(1, options.segmentLength ?? SKETCH_DEFAULTS.SEGMENT_LENGTH);
		const length = Math.hypot(to.x - from.x, to.y - from.y);
		if (length === 0) return [from, to];
		const directionX = (to.x - from.x) / length;
		const directionY = (to.y - from.y) / length;
		const count = Math.max(1, Math.ceil(length / segmentLength));
		const before = random.uniform() * overshoot;
		const after = random.uniform() * overshoot;
		return Array.from({ length: count + 1 }, (unused, index) => {
			const along = index === 0 ? -before : index === count ? length + after : (length * index) / count;
			const aside = (random.uniform() * 2 - 1) * jitter;
			return { x: from.x + directionX * along - directionY * aside, y: from.y + directionY * along + directionX * aside };
		});
	}
}

export { SketchUtils };
