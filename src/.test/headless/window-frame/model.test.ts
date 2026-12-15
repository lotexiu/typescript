import { describe, it, expect } from 'vitest';
import { signal } from '@tsr-node/signal/model';
import { WindowFrame } from '@ts/headless/window-frame/model';
import { WindowFrameUtils } from '@ts/headless/window-frame/utils';

const bounds = { x: 0, y: 0, width: 1000, height: 600 };
const minimum = { width: 100, height: 80 };
const start = { x: 200, y: 200, width: 300, height: 200 };
const limits = { bounds, minimum };

describe('WindowFrameUtils', () => {
	it('keeps a rectangle inside the bounds and above the minimum size', () => {
		expect(WindowFrameUtils.fit({ x: 900, y: 590, width: 300, height: 200 }, limits)).toEqual({ x: 700, y: 400, width: 300, height: 200 });
		expect(WindowFrameUtils.fit({ x: 10, y: 10, width: 20, height: 20 }, limits)).toEqual({ x: 10, y: 10, width: 100, height: 80 });
		expect(WindowFrameUtils.fit({ x: 0, y: 0, width: 5000, height: 5000 }, limits)).toEqual(bounds);
	});

	it('resizes an edge and leaves the opposite one still', () => {
		expect(WindowFrameUtils.resize(start, 'e', { x: 50, y: 99 }, limits)).toEqual({ x: 200, y: 200, width: 350, height: 200 });
		expect(WindowFrameUtils.resize(start, 'w', { x: -50, y: 99 }, limits)).toEqual({ x: 150, y: 200, width: 350, height: 200 });
		expect(WindowFrameUtils.resize(start, 'n', { x: 99, y: -50 }, limits)).toEqual({ x: 200, y: 150, width: 300, height: 250 });
		expect(WindowFrameUtils.resize(start, 'se', { x: 10, y: 20 }, limits)).toEqual({ x: 200, y: 200, width: 310, height: 220 });
		expect(WindowFrameUtils.resize(start, 'nw', { x: -10, y: -20 }, limits)).toEqual({ x: 190, y: 180, width: 310, height: 220 });
	});

	it('stops at the minimum without pushing the window along', () => {
		expect(WindowFrameUtils.resize(start, 'w', { x: 900, y: 0 }, limits)).toEqual({ x: 400, y: 200, width: 100, height: 200 });
		expect(WindowFrameUtils.resize(start, 'n', { x: 0, y: 900 }, limits)).toEqual({ x: 200, y: 320, width: 300, height: 80 });
	});

	it('stops at the bounds', () => {
		expect(WindowFrameUtils.resize(start, 'se', { x: 9000, y: 9000 }, limits)).toEqual({ x: 200, y: 200, width: 800, height: 400 });
		expect(WindowFrameUtils.resize(start, 'nw', { x: -9000, y: -9000 }, limits)).toEqual({ x: 0, y: 0, width: 500, height: 400 });
	});
});

describe('WindowFrame', () => {
	const create = () => new WindowFrame({ value: start, bounds, minimum });

	it('moves by the distance the pointer went, not by the corner', () => {
		const notes = create();
		expect(notes.startGesture('move', { x: 250, y: 210 })).toBe(true);
		expect(notes.gesture()).toBe('move');
		notes.pointerMove({ x: 300, y: 260 });
		expect(notes.value()).toEqual({ x: 250, y: 250, width: 300, height: 200 });
		notes.pointerUp();
		expect(notes.gesture()).toBeUndefined();
		expect(notes.pointerMove({ x: 0, y: 0 })).toBe(false);
	});

	it('resizes from a handle', () => {
		const notes = create();
		notes.startGesture('se', { x: 500, y: 400 });
		notes.pointerMove({ x: 560, y: 430 });
		expect(notes.value()).toEqual({ x: 200, y: 200, width: 360, height: 230 });
	});

	it('refuses to resize when it is fixed, but still moves', () => {
		const dialog = new WindowFrame({ value: start, resizable: false });
		expect(dialog.startGesture('se', { x: 0, y: 0 })).toBe(false);
		expect(dialog.startGesture('move', { x: 0, y: 0 })).toBe(true);
	});

	it('maximizes to the bounds, restores to its place and remembers the place', () => {
		const notes = create();
		notes.maximize();
		expect(notes.state()).toBe('maximized');
		expect(notes.frame()).toEqual(bounds);
		expect(notes.value()).toEqual(start);
		expect(notes.startGesture('move', { x: 0, y: 0 })).toBe(false);
		notes.toggleMaximize();
		expect(notes.state()).toBe('normal');
		expect(notes.frame()).toEqual(start);
	});

	it('restores a minimized window to what it was', () => {
		const notes = create();
		notes.maximize();
		notes.minimize();
		expect(notes.state()).toBe('minimized');
		expect(notes.parts.root()['aria-hidden']).toBe('true');
		notes.restore();
		expect(notes.state()).toBe('maximized');
	});

	it('follows reactive bounds', () => {
		const area = signal<typeof bounds | undefined>(bounds);
		const notes = new WindowFrame({ value: start, bounds: area });
		notes.maximize();
		area.set({ x: 0, y: 0, width: 500, height: 300 });
		expect(notes.frame()).toEqual({ x: 0, y: 0, width: 500, height: 300 });
		notes.set({ x: 400, y: 250, width: 300, height: 200 });
		expect(notes.value()).toEqual({ x: 200, y: 100, width: 300, height: 200 });
	});

	it('moves with the arrows and resizes with Ctrl', () => {
		const notes = new WindowFrame({ value: start, step: 10 });
		notes.keydown({ key: 'ArrowRight' });
		notes.keydown({ key: 'ArrowDown', shiftKey: true });
		expect(notes.value()).toMatchObject({ x: 210, y: 240 });
		notes.keydown({ key: 'ArrowRight', ctrlKey: true });
		expect(notes.value()).toMatchObject({ width: 310, height: 200 });
		expect(notes.keydown({ key: 'a' })).toBe(false);
	});

	it('ignores user intents when disabled', () => {
		const notes = new WindowFrame({ value: start, disabled: true });
		expect(notes.startGesture('move', { x: 0, y: 0 })).toBe(false);
		expect(notes.maximize()).toBe(false);
		expect(notes.set({ ...start, x: 5 })).toBe(true);
	});

	it('describes its parts', () => {
		const notes = new WindowFrame({ id: 'notes', resizable: false });
		expect(notes.parts.root()).toMatchObject({ id: 'notes', role: 'dialog', 'aria-labelledby': 'notes-title', 'data-state': 'normal' });
		expect(notes.parts.titlebar()['data-window-titlebar']).toBe('');
		expect(notes.parts.handle('se')).toMatchObject({ 'data-direction': 'se', hidden: '' });
	});
});
