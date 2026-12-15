import { describe, it, expect } from 'vitest';
import { WindowManager } from '@ts/headless/window-manager/model';

const bounds = { x: 0, y: 0, width: 1000, height: 600 };

describe('WindowManager', () => {
	const create = () => new WindowManager<{ title: string }>({ bounds, cascadeStep: 10 });

	it('opens windows in cascade, inside the bounds', () => {
		const desk = create();
		const first = desk.open('a', { size: { width: 400, height: 300 }, data: { title: 'A' } });
		const second = desk.open('b', { size: { width: 400, height: 300 }, data: { title: 'B' } });
		expect(first.frame.value()).toMatchObject({ x: 10, y: 10, width: 400, height: 300 });
		expect(second.frame.value()).toMatchObject({ x: 20, y: 20 });
		const huge = desk.open('c', { size: { width: 990, height: 590 }, data: { title: 'C' } });
		expect(huge.frame.value().x).toBe(10);
	});

	it('opens at a given rectangle', () => {
		const desk = create();
		const placed = desk.open('a', { rect: { x: 100, y: 100, width: 200, height: 200 }, data: { title: 'A' } });
		expect(placed.frame.value()).toEqual({ x: 100, y: 100, width: 200, height: 200 });
	});

	it('keeps the stacking order and the active window', () => {
		const desk = create();
		desk.open('a', { data: { title: 'A' } });
		desk.open('b', { data: { title: 'B' } });
		expect(desk.windows().map((managed) => managed.id)).toEqual(['a', 'b']);
		expect(desk.active()?.id).toBe('b');
		desk.focus('a');
		expect(desk.windows().map((managed) => managed.id)).toEqual(['b', 'a']);
		expect(desk.active()?.id).toBe('a');
		expect(desk.layerOf('a')).toBe(1);
		expect(desk.layerOf('b')).toBe(0);
	});

	it('opening an open window focuses it instead of duplicating it', () => {
		const desk = create();
		const first = desk.open('a', { data: { title: 'A' } });
		desk.open('b', { data: { title: 'B' } });
		expect(desk.open('a', { data: { title: 'A again' } })).toBe(first);
		expect(desk.windows()).toHaveLength(2);
		expect(desk.active()?.id).toBe('a');
	});

	it('behaves like a taskbar: toggle minimizes the active one and restores the others', () => {
		const desk = create();
		desk.open('a', { data: { title: 'A' } });
		desk.open('b', { data: { title: 'B' } });
		desk.toggle('b');
		expect(desk.get('b')?.frame.state()).toBe('minimized');
		expect(desk.active()?.id).toBe('a');
		desk.toggle('b');
		expect(desk.get('b')?.frame.state()).toBe('normal');
		expect(desk.active()?.id).toBe('b');
		desk.toggle('a');
		expect(desk.active()?.id).toBe('a');
	});

	it('closes windows and releases them', () => {
		const desk = create();
		desk.open('a', { data: { title: 'A' } });
		expect(desk.close('a')).toBe(true);
		expect(desk.close('a')).toBe(false);
		expect(desk.windows()).toHaveLength(0);
		expect(desk.active()).toBeUndefined();
	});

	it('minimizes and closes everything', () => {
		const desk = create();
		desk.open('a', { data: { title: 'A' } });
		desk.open('b', { data: { title: 'B' } });
		desk.minimizeAll();
		expect(desk.visible()).toHaveLength(0);
		desk.closeAll();
		expect(desk.windows()).toHaveLength(0);
	});
});
