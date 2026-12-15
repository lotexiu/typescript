import { describe, it, expect } from 'vitest';
import { LinearScale } from '@ts/scale/model';
import { ScaleUtils } from '@ts/scale/utils';

describe('ScaleUtils', () => {
	it('picks round steps', () => {
		expect(ScaleUtils.step(0, 100, 5)).toBe(20);
		expect(ScaleUtils.step(0, 1, 5)).toBe(0.2);
		expect(ScaleUtils.step(0, 7, 5)).toBe(1);
		expect(ScaleUtils.step(0, 450, 5)).toBe(100);
	});

	it('lists ticks inside the interval without floating point noise', () => {
		expect(ScaleUtils.ticks(0, 100, 5)).toEqual([0, 20, 40, 60, 80, 100]);
		expect(ScaleUtils.ticks(0, 1, 5)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
		expect(ScaleUtils.ticks(3, 97, 5)).toEqual([20, 40, 60, 80]);
		expect(ScaleUtils.ticks(100, 0, 5)).toEqual([100, 80, 60, 40, 20, 0]);
		expect(ScaleUtils.ticks(5, 5)).toEqual([5]);
		expect(ScaleUtils.ticks(Number.NaN, 5)).toEqual([]);
	});

	it('widens an interval to round ends', () => {
		expect(ScaleUtils.nice(3, 97, 5)).toEqual([0, 100]);
		expect(ScaleUtils.nice(0.13, 0.87, 5)).toEqual([0, 1]);
		expect(ScaleUtils.nice(4, 4)).toEqual([4, 4]);
	});
});

describe('LinearScale', () => {
	it('maps and inverts, also with a reversed range', () => {
		const y = new LinearScale([0, 100], [200, 0]);
		expect(y.map(25)).toBe(150);
		expect(y.invert(150)).toBe(25);
		expect(y.map(150)).toBe(-100);
	});

	it('clamps when asked', () => {
		const x = new LinearScale([0, 10], [0, 100], { clamp: true });
		expect(x.map(20)).toBe(100);
		expect(x.invert(-50)).toBe(0);
	});

	it('survives a collapsed domain or range', () => {
		expect(new LinearScale([5, 5], [0, 100]).map(5)).toBe(0);
		expect(new LinearScale([0, 10], [7, 7]).invert(7)).toBe(0);
	});

	it('builds a nice scale and its ticks', () => {
		const scale = LinearScale.nice([3, 97], [0, 100], 5);
		expect(scale.domain).toEqual([0, 100]);
		expect(scale.ticks(5)).toEqual([0, 20, 40, 60, 80, 100]);
	});
});
