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

describe('WindowFrame snapping', () => {
	const drag = (frame: WindowFrame, from: { x: number; y: number }, to: { x: number; y: number }) => {
		const started = frame.startGesture('move', from);
		frame.pointerMove(to);
		return started;
	};

	it('fills a zone, follows the bounds and goes back to its place', () => {
		const area = signal(bounds);
		const notes = new WindowFrame({ value: start, bounds: area, minimum });
		expect(notes.place('right')).toBe(true);
		expect(notes.frame()).toEqual({ x: 500, y: 0, width: 500, height: 600 });
		expect(notes.value()).toEqual(start);
		expect(notes.parts.root()['data-zone']).toBe('right');
		area.set({ x: 0, y: 0, width: 1200, height: 700 });
		expect(notes.frame()).toEqual({ x: 600, y: 0, width: 600, height: 700 });
		notes.restore();
		expect(notes.placement()).toBeUndefined();
		expect(notes.frame()).toEqual(start);
	});

	it('goes back to the zone after maximizing or minimizing', () => {
		const notes = new WindowFrame({ value: start, bounds });
		notes.place('left');
		notes.toggleMaximize();
		expect(notes.placement()).toBe('maximized');
		notes.toggleMaximize();
		expect(notes.placement()).toBe('left');
		notes.minimize();
		notes.restore();
		expect(notes.placement()).toBe('left');
	});

	it('replaces the zone when placed as maximized', () => {
		const notes = new WindowFrame({ value: start, bounds });
		notes.place('left');
		notes.place('maximized');
		notes.restore();
		expect(notes.placement()).toBeUndefined();
		expect(notes.frame()).toEqual(start);
	});

	it('walks through the placements with the arrows', () => {
		const notes = new WindowFrame({ value: start, bounds });
		const placements = ['ArrowLeft', 'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].map((key) => {
			notes.placeByKey(key);
			return notes.placement();
		});
		expect(placements).toEqual(['left', 'top-left', 'maximized', undefined, 'right', undefined]);
		notes.placeByKey('ArrowDown');
		expect(notes.state()).toBe('minimized');
		expect(notes.placeByKey('ArrowLeft')).toBe(false);
	});

	it('previews and snaps when dragged to an edge, keeping the place it had before the drag', () => {
		const notes = new WindowFrame({ value: start, bounds, snap: true });
		drag(notes, { x: 250, y: 210 }, { x: 2, y: 300 });
		expect(notes.dropRect()).toEqual({ x: 0, y: 0, width: 500, height: 600 });
		notes.pointerUp();
		expect(notes.dropPlacement()).toBeUndefined();
		expect(notes.placement()).toBe('left');
		expect(notes.value()).toEqual(start);
	});

	it('does not snap when the drag is cancelled, when it barely moved or without the option', () => {
		const notes = new WindowFrame({ value: start, bounds, snap: true });
		drag(notes, { x: 250, y: 210 }, { x: 2, y: 300 });
		notes.pointerCancel();
		expect(notes.placement()).toBeUndefined();
		const nearTop = new WindowFrame({ value: { ...start, y: 0 }, bounds, snap: true });
		drag(nearTop, { x: 250, y: 4 }, { x: 252, y: 5 });
		nearTop.pointerUp();
		expect(nearTop.placement()).toBeUndefined();
		const plain = new WindowFrame({ value: start, bounds });
		drag(plain, { x: 250, y: 210 }, { x: 2, y: 300 });
		plain.pointerUp();
		expect(plain.placement()).toBeUndefined();
	});

	it('pulls a snapped window out at its own size, with the pointer at the same share of the title bar', () => {
		const notes = new WindowFrame({ value: start, bounds });
		notes.place('left');
		notes.startGesture('move', { x: 250, y: 12 });
		notes.pointerMove({ x: 252, y: 13 });
		expect(notes.placement()).toBe('left');
		notes.pointerMove({ x: 400, y: 112 });
		expect(notes.placement()).toBeUndefined();
		expect(notes.value()).toEqual({ x: 250, y: 100, width: 300, height: 200 });
		notes.pointerMove({ x: 420, y: 122 });
		expect(notes.value()).toEqual({ x: 270, y: 110, width: 300, height: 200 });
	});

	it('pulls a maximized window out only when asked to, and a plain click leaves it maximized', () => {
		const notes = new WindowFrame({ value: start, bounds, dragToRestore: true });
		notes.maximize();
		expect(notes.startGesture('se', { x: 0, y: 0 })).toBe(false);
		notes.startGesture('move', { x: 500, y: 12 });
		notes.pointerUp();
		expect(notes.state()).toBe('maximized');
		expect(drag(notes, { x: 500, y: 12 }, { x: 500, y: 60 })).toBe(true);
		expect(notes.state()).toBe('normal');
		expect(notes.value()).toEqual({ x: 350, y: 48, width: 300, height: 200 });
		expect(new WindowFrame({ value: start, bounds, snap: true, dragToRestore: false, state: 'maximized' }).startGesture('move', { x: 0, y: 0 })).toBe(false);
	});

	it('goes back to its first place after moving from one zone to another', () => {
		const notes = new WindowFrame({ value: start, bounds, snap: true });
		notes.place('left');
		drag(notes, { x: 250, y: 12 }, { x: 999, y: 300 });
		notes.pointerUp();
		expect(notes.placement()).toBe('right');
		expect(notes.value()).toEqual(start);
	});

	it('resizing or using the arrows takes what is drawn as the new place', () => {
		const notes = new WindowFrame({ value: start, bounds, step: 10 });
		notes.place('left');
		notes.startGesture('e', { x: 500, y: 300 });
		notes.pointerMove({ x: 560, y: 300 });
		expect(notes.placement()).toBeUndefined();
		expect(notes.value()).toEqual({ x: 0, y: 0, width: 560, height: 600 });
		notes.pointerUp();
		notes.place('left');
		notes.keydown({ key: 'ArrowRight' });
		expect(notes.value()).toEqual({ x: 10, y: 0, width: 500, height: 600 });
	});

	it('refuses zones without bounds, on a fixed window and when disabled', () => {
		expect(new WindowFrame({ value: start }).place('left')).toBe(false);
		expect(new WindowFrame({ value: start, bounds, resizable: false }).place('left')).toBe(false);
		expect(new WindowFrame({ value: start, bounds, disabled: true }).place('left')).toBe(false);
		const dialog = new WindowFrame({ value: start, bounds, resizable: false, snap: true });
		drag(dialog, { x: 250, y: 210 }, { x: 2, y: 300 });
		expect(dialog.dropPlacement()).toBeUndefined();
	});
});
