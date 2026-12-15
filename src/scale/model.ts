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

export { LinearScale };
