import { describe, it, expect } from 'vitest';
import { computed } from '@tsr-node/computed/model';
import { Series } from '@ts/series/model';
import { SeriesUtils } from '@ts/series/utils';

describe('SeriesUtils', () => {
	it('interpolates percentiles', () => {
		expect(SeriesUtils.percentile([1, 2, 3, 4, 5], 0.5)).toBe(3);
		expect(SeriesUtils.percentile([0, 10], 0.25)).toBe(2.5);
		expect(SeriesUtils.percentile([], 0.5)).toBeNaN();
	});

	it('summarizes samples', () => {
		const summary = SeriesUtils.summary([5, 1, 3, 2, 4]);
		expect(summary).toMatchObject({ count: 5, minimum: 1, maximum: 5, mean: 3, median: 3 });
		expect(SeriesUtils.summary([]).mean).toBeNaN();
	});

	it('keeps spikes when reducing', () => {
		const values = Array.from({ length: 100 }, (_, index) => (index === 42 ? 500 : 1));
		const buckets = SeriesUtils.downsample(values, 10);
		expect(buckets).toHaveLength(10);
		expect(Math.max(...buckets.map((bucket) => bucket.maximum))).toBe(500);
		expect(SeriesUtils.downsample([1, 2], 10)).toEqual([{ minimum: 1, maximum: 1 }, { minimum: 2, maximum: 2 }]);
		expect(SeriesUtils.downsample([], 10)).toEqual([]);
	});

	it('averages over a window', () => {
		expect(SeriesUtils.movingAverage([2, 4, 6, 8], 2)).toEqual([2, 3, 5, 7]);
	});
});

describe('Series', () => {
	it('keeps the newest samples, oldest first', () => {
		const series = new Series(3);
		[1, 2, 3, 4, 5].forEach((value) => series.push(value));
		expect(series.values()).toEqual([3, 4, 5]);
		expect(series.latest()).toBe(5);
	});

	it('is reactive', () => {
		const series = new Series(5);
		const total = computed(() => series.values().reduce((sum, value) => sum + value, 0));
		expect(total()).toBe(0);
		series.push(4);
		series.push(6);
		expect(total()).toBe(10);
		expect(series.summary().mean).toBe(5);
		series.clear();
		expect(series.values()).toEqual([]);
		expect(series.latest()).toBeUndefined();
	});
});
