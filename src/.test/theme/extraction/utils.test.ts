import { describe, it, expect } from 'vitest';
import { ColorExtractionUtils } from '@ts/theme/extraction/utils';

function fill(parts: readonly (readonly [number, number, number, number])[]): Uint8ClampedArray {
	const pixels: number[] = [];
	for (const [red, green, blue, count] of parts) {
		for (let index = 0; index < count; index += 1) pixels.push(red, green, blue, 255);
	}
	return Uint8ClampedArray.from(pixels);
}

describe('ColorExtractionUtils.extract', () => {
	it('finds each flat color with its share, most common first', () => {
		const colors = ColorExtractionUtils.extract(fill([[255, 0, 0, 300], [0, 0, 255, 100]]), { count: 2 });
		expect(colors.map((color) => color.hex)).toEqual(['#ff0000', '#0000ff']);
		expect(colors[0].share).toBeCloseTo(0.75, 5);
		expect(colors[1].share).toBeCloseTo(0.25, 5);
	});

	it('averages colors that are close instead of listing each one', () => {
		const colors = ColorExtractionUtils.extract(fill([[200, 20, 20, 100], [210, 25, 25, 100]]), { count: 1 });
		expect(colors).toHaveLength(1);
		expect(colors[0].red).toBeGreaterThan(200);
		expect(colors[0].red).toBeLessThan(210);
	});

	it('returns fewer colors than asked when the image has fewer', () => {
		expect(ColorExtractionUtils.extract(fill([[10, 200, 30, 50]]), { count: 5 })).toHaveLength(1);
	});

	it('ignores transparent pixels and answers empty when nothing is left', () => {
		const pixels = Uint8ClampedArray.from([255, 0, 0, 0, 0, 255, 0, 255]);
		expect(ColorExtractionUtils.extract(pixels).map((color) => color.hex)).toEqual(['#00ff00']);
		expect(ColorExtractionUtils.extract(Uint8ClampedArray.from([1, 2, 3, 0]))).toEqual([]);
		expect(ColorExtractionUtils.extract([])).toEqual([]);
	});

	it('reads large images with a step', () => {
		const colors = ColorExtractionUtils.extract(fill([[0, 128, 0, 20000]]), { count: 3, maximumSamples: 500 });
		expect(colors).toHaveLength(1);
		expect(colors[0].hex).toBe('#008000');
	});

	it('reports lightness and chroma', () => {
		const [gray] = ColorExtractionUtils.extract(fill([[128, 128, 128, 10]]));
		expect(gray.chroma).toBeLessThan(0.01);
		const [white] = ColorExtractionUtils.extract(fill([[255, 255, 255, 10]]));
		expect(white.lightness).toBeCloseTo(1, 2);
	});
});

describe('ColorExtractionUtils.pickAccent', () => {
	it('prefers a colorful color of usable lightness over a bigger dull one', () => {
		const colors = ColorExtractionUtils.extract(fill([[90, 90, 92, 800], [230, 60, 90, 100], [8, 8, 8, 400]]), { count: 3 });
		expect(ColorExtractionUtils.pickAccent(colors)?.hex).toBe('#e63c5a');
	});

	it('falls back to the most colorful when none is suitable, and to undefined when empty', () => {
		const colors = ColorExtractionUtils.extract(fill([[5, 5, 5, 100], [250, 250, 250, 100]]), { count: 2 });
		expect(ColorExtractionUtils.pickAccent(colors)).toBeDefined();
		expect(ColorExtractionUtils.pickAccent([])).toBeUndefined();
	});
});

describe('ColorExtractionUtils.averageLightness', () => {
	it('weights by share and is NaN for nothing', () => {
		const dark = ColorExtractionUtils.averageLightness(ColorExtractionUtils.extract(fill([[10, 10, 10, 90], [250, 250, 250, 10]]), { count: 2 }));
		expect(dark).toBeLessThan(0.3);
		expect(ColorExtractionUtils.averageLightness([])).toBeNaN();
	});
});
