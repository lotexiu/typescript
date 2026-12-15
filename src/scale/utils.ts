import { DEFAULT_TICK_COUNT, TICK_ERROR_BREAKS, TICK_PRECISION_DIGITS } from './declarations';
import { TInterval } from './types';

/** Round numbers for chart axes. */
class ScaleUtils {
	/** The step between ticks: a power of ten times 1, 2 or 5, close to `(max - min) / count`. */
	static step(min: number, max: number, count: number = DEFAULT_TICK_COUNT): number {
		const raw = (max - min) / Math.max(1, count);
		const power = Math.floor(Math.log10(raw));
		const error = raw / 10 ** power;
		const factor = error >= TICK_ERROR_BREAKS.TEN ? 10 : error >= TICK_ERROR_BREAKS.FIVE ? 5 : error >= TICK_ERROR_BREAKS.TWO ? 2 : 1;
		return factor * 10 ** power;
	}

	/** Round values inside `[min, max]`, about `count` of them. */
	static ticks(min: number, max: number, count: number = DEFAULT_TICK_COUNT): number[] {
		if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
		if (min === max) return [min];
		const [low, high] = min < max ? [min, max] : [max, min];
		const step = ScaleUtils.step(low, high, count);
		const first = Math.ceil(low / step - Number.EPSILON);
		const last = Math.floor(high / step + Number.EPSILON);
		const ticks = Array.from({ length: last - first + 1 }, (_, position) => Number(((first + position) * step).toPrecision(TICK_PRECISION_DIGITS)));
		return min < max ? ticks : ticks.reverse();
	}

	/** The interval widened to round ends, so an axis starts and ends on a tick. */
	static nice(min: number, max: number, count: number = DEFAULT_TICK_COUNT): TInterval {
		if (!Number.isFinite(min) || !Number.isFinite(max) || min === max) return [min, max];
		const step = ScaleUtils.step(min, max, count);
		return [Number((Math.floor(min / step) * step).toPrecision(TICK_PRECISION_DIGITS)), Number((Math.ceil(max / step) * step).toPrecision(TICK_PRECISION_DIGITS))];
	}
}

export { ScaleUtils };
