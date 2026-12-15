import { SUMMARY_PERCENTILES } from './declarations';
import { TSeriesBucket, TSeriesSummary } from './types';

/** Statistics and reduction of lists of samples, for monitors and charts. */
class SeriesUtils {
	/** The value below which a fraction of the samples fall (linear interpolation); the samples must be sorted ascending. */
	static percentile(sorted: readonly number[], fraction: number): number {
		if (sorted.length === 0) return Number.NaN;
		const position = Math.min(1, Math.max(0, fraction)) * (sorted.length - 1);
		const below = Math.floor(position);
		const above = Math.ceil(position);
		return sorted[below] + (sorted[above] - sorted[below]) * (position - below);
	}

	/** Count, extremes, mean, median and the 95th and 99th percentiles; `NaN` fields for an empty list. */
	static summary(values: readonly number[]): TSeriesSummary {
		const sorted = [...values].sort((left, right) => left - right);
		const total = sorted.reduce((sum, value) => sum + value, 0);
		return {
			count: sorted.length,
			minimum: sorted[0] ?? Number.NaN,
			maximum: sorted.at(-1) ?? Number.NaN,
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
			const stretch = values.slice(Math.floor((bucket * values.length) / buckets), Math.floor(((bucket + 1) * values.length) / buckets));
			return { minimum: Math.min(...stretch), maximum: Math.max(...stretch) };
		});
	}

	/** Each sample averaged with the `window - 1` before it. */
	static movingAverage(values: readonly number[], window: number): number[] {
		const size = Math.max(1, Math.floor(window));
		return values.map((_, index) => {
			const stretch = values.slice(Math.max(0, index - size + 1), index + 1);
			return stretch.reduce((sum, value) => sum + value, 0) / stretch.length;
		});
	}
}

export { SeriesUtils };
