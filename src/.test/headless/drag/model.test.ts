import { describe, it, expect } from 'vitest';
import { signal } from '@tsr-node/signal/model';
import { Drag } from '@ts/headless/drag/model';
import { DragUtils } from '@ts/headless/drag/utils';

const viewport = { x: 0, y: 0, width: 1000, height: 600 };

describe('DragUtils', () => {
	it('clamps, and lets the minimum win when the range is inverted', () => {
		expect(DragUtils.clamp(5, 0, 10)).toBe(5);
		expect(DragUtils.clamp(-5, 0, 10)).toBe(0);
		expect(DragUtils.clamp(50, 0, 10)).toBe(10);
		expect(DragUtils.clamp(50, 0, -20)).toBe(0);
	});

	it('keeps the far edges of the element inside the bounds', () => {
		const limits = { bounds: viewport, size: { width: 200, height: 100 }, axis: 'both' as const };
		expect(DragUtils.constrain({ x: 900, y: 590 }, { x: 0, y: 0 }, limits)).toEqual({ x: 800, y: 500 });
		expect(DragUtils.constrain({ x: -30, y: -30 }, { x: 0, y: 0 }, limits)).toEqual({ x: 0, y: 0 });
	});

	it('locks an axis to the current coordinate', () => {
		const horizontal = { bounds: undefined, size: { width: 0, height: 0 }, axis: 'horizontal' as const };
		expect(DragUtils.constrain({ x: 40, y: 90 }, { x: 10, y: 20 }, horizontal)).toEqual({ x: 40, y: 20 });
		const vertical = { ...horizontal, axis: 'vertical' as const };
		expect(DragUtils.constrain({ x: 40, y: 90 }, { x: 10, y: 20 }, vertical)).toEqual({ x: 10, y: 90 });
	});
});

describe('Drag', () => {
	it('starts at the origin and keeps the point it was given', () => {
		expect(new Drag().value()).toEqual({ x: 0, y: 0 });
		expect(new Drag({ value: { x: 30, y: 40 } }).value()).toEqual({ x: 30, y: 40 });
	});

	it('moves where it was grabbed, not by the corner', () => {
		const panel = new Drag({ value: { x: 100, y: 100 } });
		expect(panel.pointerDown({ x: 130, y: 120 })).toBe(true);
		expect(panel.dragging()).toBe(true);
		panel.pointerMove({ x: 230, y: 170 });
		expect(panel.value()).toEqual({ x: 200, y: 150 });
		panel.pointerUp();
		expect(panel.dragging()).toBe(false);
	});

	it('ignores moves when no drag started or after it ended', () => {
		const panel = new Drag();
		expect(panel.pointerMove({ x: 50, y: 50 })).toBe(false);
		panel.pointerDown({ x: 0, y: 0 });
		panel.pointerUp();
		expect(panel.pointerMove({ x: 50, y: 50 })).toBe(false);
		expect(panel.value()).toEqual({ x: 0, y: 0 });
	});

	it('stays inside the bounds using its size, and follows a reactive bounds', () => {
		const bounds = signal<typeof viewport | undefined>(viewport);
		const panel = new Drag({ bounds, size: { width: 300, height: 200 } });
		panel.pointerDown({ x: 0, y: 0 });
		panel.pointerMove({ x: 5000, y: 5000 });
		expect(panel.value()).toEqual({ x: 700, y: 400 });
		bounds.set({ x: 0, y: 0, width: 500, height: 300 });
		panel.pointerMove({ x: 5000, y: 5000 });
		expect(panel.value()).toEqual({ x: 200, y: 100 });
	});

	it('uses the size updated by the adapter when a drag starts', () => {
		const panel = new Drag({ bounds: viewport });
		panel.size.set({ width: 400, height: 100 });
		panel.pointerDown({ x: 0, y: 0 });
		panel.pointerMove({ x: 5000, y: 0 });
		expect(panel.value().x).toBe(600);
	});

	it('moves along one axis only', () => {
		const handle = new Drag({ axis: 'horizontal' });
		handle.pointerDown({ x: 0, y: 0 });
		handle.pointerMove({ x: 80, y: 80 });
		expect(handle.value()).toEqual({ x: 80, y: 0 });
	});

	it('ignores user intents when disabled or read-only, but not set', () => {
		const panel = new Drag({ disabled: true });
		expect(panel.pointerDown({ x: 0, y: 0 })).toBe(false);
		expect(panel.dragging()).toBe(false);
		expect(panel.keydown({ key: 'ArrowRight' })).toBe(false);
		expect(panel.set({ x: 5, y: 5 })).toBe(true);
		expect(panel.value()).toEqual({ x: 5, y: 5 });
	});

	it('refuses values that are not finite numbers', () => {
		const panel = new Drag({ value: { x: 1, y: 1 } });
		expect(panel.set({ x: Number.NaN, y: 3 })).toBe(false);
		expect(panel.value()).toEqual({ x: 1, y: 1 });
	});

	it('moves with the arrow keys, further with shift', () => {
		const panel = new Drag({ step: 5 });
		panel.keydown({ key: 'ArrowRight' });
		panel.keydown({ key: 'ArrowDown' });
		expect(panel.value()).toEqual({ x: 5, y: 5 });
		panel.keydown({ key: 'ArrowLeft', shiftKey: true });
		expect(panel.value()).toEqual({ x: -45, y: 5 });
		expect(panel.keydown({ key: 'a' })).toBe(false);
	});

	it('goes back to the initial position and reports it as dirty meanwhile', () => {
		const panel = new Drag({ value: { x: 10, y: 10 } });
		panel.moveBy(5, 5);
		expect(panel.dirty()).toBe(true);
		panel.reset();
		expect(panel.value()).toEqual({ x: 10, y: 10 });
		expect(panel.dirty()).toBe(false);
	});

	it('uses an external writable as its state', () => {
		const position = signal({ x: 1, y: 2 });
		const panel = new Drag({ value: position });
		panel.moveBy(10, 10);
		expect(position()).toEqual({ x: 11, y: 12 });
	});

	it('describes the root part', () => {
		const panel = new Drag({ id: 'window' });
		expect(panel.parts.root()).toMatchObject({ id: 'window', tabindex: 0, 'data-axis': 'both' });
		panel.pointerDown({ x: 0, y: 0 });
		expect(panel.parts.root()['data-dragging']).toBe('');
	});
});
