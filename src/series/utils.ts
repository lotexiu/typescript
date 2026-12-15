import { SUMMARY_PERCENTILES } from './declarations';
import { TSeriesBucket, TSeriesSummary } from './types';

/** Statistics and reduction of lists of samples, for monitors and charts. */
class SeriesUtils {
	/** The value below which a fraction of the samples fall (linear interpolation); the samples must be sorted ascending. */
	static percentile(sorted: ArrayLike<number>, fraction: number): number {
		if (sorted.length === 0) return Number.NaN;
		const position = Math.min(1, Math.max(0, fraction)) * (sorted.length - 1);
		const below = Math.floor(position);
		const above = Math.ceil(position);
		return sorted[below] + (sorted[above] - sorted[below]) * (position - below);
	}

	/** Count, extremes, mean, median and the 95th and 99th percentiles; `NaN` fields for an empty list. */
	static summary(values: readonly number[]): TSeriesSummary {
		const sorted = Float64Array.from(values).sort();
		let total = 0;
		for (let index = 0; index < sorted.length; index++) total += sorted[index];
		return {
			count: sorted.length,
			minimum: sorted.length === 0 ? Number.NaN : sorted[0],
			maximum: sorted.length === 0 ? Number.NaN : sorted[sorted.length - 1],
			mean: sorted.length === 0 ? Number.NaN : total / sorted.length,
			median: SeriesUtils.percentile(sorted, SUMMARY_PERCENTILES.MEDIAN),
			p95: SeriesUtils.percentile(sorted, SUMMARY_PERCENTILES.HIGH),
			p99: SeriesUtils.percentile(sorted, SUMMARY_PERCENTILES.EXTREME),
		};
	}

	/** Reduces the samples to at most `buckets` stretches, keeping the smallest and largest of each. */
	static downsample(values: readonly number[], buckets: number): TSeriesBucket[] {
		if (buckets <= 0 || values.length === 0) return [];
		if (values.length <= buckets) return values.map((value) => ({ minimum: value, maximum: value }));
		return Array.from({ length: buckets }, (_, bucket) => {
			const from = Math.floor((bucket * values.length) / buckets);
			const to = Math.floor(((bucket + 1) * values.length) / buckets);
			let minimum = Infinity;
			let maximum = -Infinity;
			for (let index = from; index < to; index++) {
				if (values[index] < minimum) minimum = values[index];
				if (values[index] > maximum) maximum = values[index];
			}
			return { minimum, maximum };
		});
	}

	/** Each sample averaged with the `window - 1` before it. */
	static movingAverage(values: readonly number[], window: number): number[] {
		const size = Math.max(1, Math.floor(window));
		let sum = 0;
		return values.map((value, index) => {
			sum += value;
			if (index >= size) sum -= values[index - size];
			return sum / Math.min(index + 1, size);
		});
	}
}

export { SeriesUtils };
