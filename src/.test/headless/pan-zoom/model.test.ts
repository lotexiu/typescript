import { describe, it, expect } from 'vitest';
import { PanZoom } from '@ts/headless/pan-zoom/model';
import { PanZoomUtils } from '@ts/headless/pan-zoom/utils';

describe('PanZoomUtils', () => {
	it('keeps the point under the cursor still while zooming', () => {
		const view = { x: 10, y: 20, scale: 1 };
		const center = { x: 110, y: 120 };
		const zoomed = PanZoomUtils.zoomAt(view, 2, center, 0.1, 10);
		expect(PanZoomUtils.contentPoint(zoomed, center)).toEqual(PanZoomUtils.contentPoint(view, center));
		expect(zoomed.scale).toBe(2);
	});

	it('stays between the scale limits', () => {
		expect(PanZoomUtils.zoomAt({ x: 0, y: 0, scale: 9 }, 5, { x: 0, y: 0 }, 0.1, 10).scale).toBe(10);
		expect(PanZoomUtils.zoomAt({ x: 0, y: 0, scale: 0.2 }, 0.1, { x: 0, y: 0 }, 0.1, 10).scale).toBe(0.1);
	});

	it('fits and centers the content', () => {
		expect(PanZoomUtils.fit({ width: 200, height: 100 }, { width: 100, height: 100 }, 0.05, 20)).toEqual({ x: 0, y: 25, scale: 0.5 });
		expect(PanZoomUtils.fit({ width: 50, height: 50 }, { width: 100, height: 100 }, 0.05, 20, true)).toEqual({ x: 25, y: 25, scale: 1 });
	});
});

describe('PanZoom', () => {
	it('pans by the distance the pointer went', () => {
		const view = new PanZoom({ value: { x: 5, y: 5, scale: 2 } });
		expect(view.pan({ x: 10, y: 10 })).toBe(false);
		view.startPan({ x: 100, y: 100 });
		expect(view.panning()).toBe(true);
		view.pan({ x: 130, y: 90 });
		expect(view.value()).toEqual({ x: 35, y: -5, scale: 2 });
		view.endPan();
		expect(view.panning()).toBe(false);
	});

	it('zooms around a point', () => {
		const view = new PanZoom();
		view.zoomAt(2, { x: 50, y: 50 });
		expect(view.value()).toEqual({ x: -50, y: -50, scale: 2 });
	});

	it('fits, goes to the real size and refits with the keys', () => {
		const view = new PanZoom();
		view.fit({ width: 400, height: 200 }, { width: 200, height: 200 });
		expect(view.value()).toEqual({ x: 0, y: 50, scale: 0.5 });
		view.keydown({ key: '1' });
		expect(view.value()).toEqual({ x: -100, y: 0, scale: 1 });
		view.keydown({ key: '0' });
		expect(view.value().scale).toBe(0.5);
	});

	it('zooms with + and - around the center of the viewport', () => {
		const view = new PanZoom();
		view.fit({ width: 100, height: 100 }, { width: 100, height: 100 });
		view.keydown({ key: '+' });
		expect(view.value().scale).toBe(1.25);
		view.keydown({ key: '-' });
		expect(view.value().scale).toBe(1);
	});

	it('pans with the arrows', () => {
		const view = new PanZoom();
		view.keydown({ key: 'ArrowLeft' });
		view.keydown({ key: 'ArrowDown' });
		expect(view.value()).toMatchObject({ x: 40, y: -40 });
	});

	it('refuses invalid values and ignores user intents when disabled', () => {
		const view = new PanZoom({ disabled: true });
		expect(view.zoomAt(2, { x: 0, y: 0 })).toBe(false);
		expect(view.set({ x: Number.NaN, y: 0, scale: 1 })).toBe(false);
		expect(view.set({ x: 0, y: 0, scale: 0 })).toBe(false);
		expect(view.set({ x: 0, y: 0, scale: 500 })).toBe(true);
		expect(view.value().scale).toBe(20);
	});
});
