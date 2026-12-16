import { describe, it, expect } from 'vitest';
import { SketchUtils } from '@ts/geometry/sketch/utils';

const numbers = (path: string) => path.split(/[^-\d.]+/).filter((piece) => piece !== '').map(Number);
const rectangle = { x: 10, y: 10, width: 200, height: 100 };

describe('SketchUtils', () => {
	it('draws the same thing for the same seed and another for another', () => {
		expect(SketchUtils.rectangle(rectangle, { seed: 3 })).toBe(SketchUtils.rectangle(rectangle, { seed: 3 }));
		expect(SketchUtils.rectangle(rectangle, { seed: 3 })).not.toBe(SketchUtils.rectangle(rectangle, { seed: 4 }));
	});

	it('draws four strokes for a rectangle and one closed shape to fill it', () => {
		expect(SketchUtils.rectangle(rectangle).split('M')).toHaveLength(5);
		const shape = SketchUtils.shape(rectangle);
		expect(shape.split('M')).toHaveLength(2);
		expect(shape.endsWith('Z')).toBe(true);
	});

	it('is straight and exact without jitter and overshoot', () => {
		expect(SketchUtils.shape(rectangle, { jitter: 0, segmentLength: 1000 })).toBe('M10 10L210 10L210 110L10 110Z');
	});

	it('stays near the line it follows', () => {
		const values = numbers(SketchUtils.line({ x: 0, y: 50 }, { x: 300, y: 50 }, { jitter: 2, overshoot: 5, segmentLength: 30 }));
		const horizontal = values.filter((unused, index) => index % 2 === 0);
		const vertical = values.filter((unused, index) => index % 2 === 1);
		expect(Math.min(...horizontal)).toBeGreaterThanOrEqual(-8);
		expect(Math.max(...horizontal)).toBeLessThanOrEqual(308);
		expect(Math.min(...vertical)).toBeGreaterThanOrEqual(46);
		expect(Math.max(...vertical)).toBeLessThanOrEqual(54);
	});

	it('gives the asked number of different variants', () => {
		const variants = SketchUtils.variants(3, { seed: 'frame' }, (options) => SketchUtils.rectangle(rectangle, options));
		expect(variants).toHaveLength(3);
		expect(new Set(variants).size).toBe(3);
	});

	it('copes with a line of no length', () => {
		expect(() => SketchUtils.line({ x: 1, y: 1 }, { x: 1, y: 1 })).not.toThrow();
	});
});
