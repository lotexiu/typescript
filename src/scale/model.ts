import { LOG_TICK_MULTIPLES } from './declarations';
import { ScaleUtils } from './utils';
import { TInterval, TLinearScaleOptions } from './types';

/**
 * Maps numbers from a domain (data) to a range (pixels) in a straight line, and back — the scale behind a chart axis.
 * A reversed range (`[height, 0]`) puts large values at the top of an SVG.
 * @example
 * const y = new LinearScale([0, 100], [200, 0])
 * y.map(25) // 150
 * y.invert(150) // 25
 */
class LinearScale {
	/** Data interval. */
	readonly domain: TInterval;
	/** Pixel interval. */
	readonly range: TInterval;
	readonly #clamp: boolean;

	constructor(domain: TInterval, range: TInterval, options: TLinearScaleOptions = {}) {
		this.domain = domain;
		this.range = range;
		this.#clamp = options.clamp ?? false;
	}

	/** A scale whose domain is widened to round ends. */
	static nice(domain: TInterval, range: TInterval, count?: number, options?: TLinearScaleOptions): LinearScale {
		return new LinearScale(ScaleUtils.nice(domain[0], domain[1], count), range, options);
	}

	/** The pixel for a value. */
	map(value: number): number {
		const [domainStart, domainEnd] = this.domain;
		const [rangeStart, rangeEnd] = this.range;
		if (domainStart === domainEnd) return rangeStart;
		const ratio = (value - domainStart) / (domainEnd - domainStart);
		return rangeStart + (this.#clamp ? Math.min(1, Math.max(0, ratio)) : ratio) * (rangeEnd - rangeStart);
	}

	/** The value for a pixel. */
	invert(position: number): number {
		const [domainStart, domainEnd] = this.domain;
		const [rangeStart, rangeEnd] = this.range;
		if (rangeStart === rangeEnd) return domainStart;
		const ratio = (position - rangeStart) / (rangeEnd - rangeStart);
		return domainStart + (this.#clamp ? Math.min(1, Math.max(0, ratio)) : ratio) * (domainEnd - domainStart);
	}

	/** Round values inside the domain. */
	ticks(count?: number): number[] {
		return ScaleUtils.ticks(this.domain[0], this.domain[1], count);
	}
}

/**
 * Like `LinearScale`, but equal ratios of the value take equal space: 100 → 1000 is as long as 1000 → 10000. The scale behind
 * frequency axes and anything that spans several orders of magnitude. The domain must be positive.
 * @example
 * const frequencyAxis = new LogScale([20, 20000], [0, 300])
 * frequencyAxis.map(200) // 100
 * frequencyAxis.invert(200) // 2000
 */
class LogScale {
	/** Data interval, both ends above zero. */
	readonly domain: TInterval;
	/** Pixel interval. */
	readonly range: TInterval;
	readonly #exponents: LinearScale;

	constructor(domain: TInterval, range: TInterval, options: TLinearScaleOptions = {}) {
		this.domain = domain;
		this.range = range;
		this.#exponents = new LinearScale([Math.log10(domain[0]), Math.log10(domain[1])], range, options);
	}

	/** The pixel for a value. */
	map(value: number): number {
		return this.#exponents.map(Math.log10(value));
	}

	/** The value for a pixel. */
	invert(position: number): number {
		return 10 ** this.#exponents.invert(position);
	}

	/** Round values inside the domain: `multiples` of each power of ten. */
	ticks(multiples: readonly number[] = LOG_TICK_MULTIPLES): number[] {
		const low = Math.min(...this.domain);
		const high = Math.max(...this.domain);
		const ticks: number[] = [];
		for (let power = Math.floor(Math.log10(low)); power <= Math.floor(Math.log10(high)); power++) {
			for (const multiple of multiples) {
				const tick = multiple * 10 ** power;
				if (tick >= low && tick <= high) ticks.push(tick);
			}
		}
		return ticks;
	}
}

export { LinearScale, LogScale };
