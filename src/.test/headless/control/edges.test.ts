import { describe, it, expect } from 'vitest';
import { signal } from '@tsr-node/signal/model';
import { Drag } from '@ts/headless/drag/model';
import { Listbox } from '@ts/headless/listbox/model';
import { Slider } from '@ts/headless/slider/model';
import { Virtualizer } from '@ts/headless/virtualizer/model';
import { WindowManager } from '@ts/headless/window-manager/model';
import { WindowFrame } from '@ts/headless/window-frame/model';

const bounds = { x: 0, y: 0, width: 800, height: 600 };

describe('valor inicial', () => {
	it('é normalizado como o set faria, sem escrever num signal de fora', () => {
		expect(new WindowFrame({ bounds, value: { x: 5000, y: 0, width: 400, height: 300 } }).value().x).toBe(400);
		expect(new WindowManager({ bounds }).open('a', { data: undefined, rect: { x: 5000, y: 0, width: 400, height: 300 } }).frame.value().x).toBe(400);
		expect(new Drag({ bounds, size: { width: 50, height: 50 }, value: { x: 5000, y: 0 } }).value()).toEqual({ x: 750, y: 0 });
		expect(new Listbox({ items: ['a', 'b'], value: ['a', 'b', 'b'] }).value()).toEqual(['b']);
		expect(new Listbox({ items: ['a', 'b'], selectionMode: 'multiple', value: ['a', 'a', 'x'] }).value()).toEqual(['a', 'x']);
		const external = signal({ x: 5000, y: 0 });
		new Drag({ bounds, value: external });
		expect(external()).toEqual({ x: 5000, y: 0 });
	});

	it('o arrasto é reencaixado quando a área encolhe', () => {
		const area = signal(bounds);
		const drag = new Drag({ bounds: area, size: { width: 50, height: 50 }, value: { x: 700, y: 500 } });
		area.set({ x: 0, y: 0, width: 300, height: 200 });
		expect(drag.value()).toEqual({ x: 250, y: 150 });
	});
});

describe('slider com entradas inválidas', () => {
	it('com step zero ou negativo o teclado anda um centésimo da faixa', () => {
		for (const step of [0, -5]) {
			const slider = new Slider({ min: 0, max: 10, step, value: 5 });
			slider.keydown({ key: 'ArrowRight' });
			expect(slider.value()).toBeCloseTo(5.1);
		}
	});

	it('ignora ponteiro sem medida e não inverte a faixa', () => {
		const slider = new Slider({ value: 50 });
		expect(slider.pointerDown(10, 0)).toBe(false);
		expect(slider.pointerDown(Number.NaN, 100)).toBe(false);
		expect([slider.value(), slider.dragging()]).toEqual([50, false]);
		expect(new Slider({ min: 10, max: 0 }).parts.thumb()['aria-valuemax']).toBe(10);
	});
});

describe('virtualizador com entradas inválidas', () => {
	it('mantém o estado utilizável', () => {
		const list = new Virtualizer({ count: 100, itemSize: 30, viewportSize: 300, overscan: 2.5 });
		list.scroll(1500);
		list.scroll(Number.NaN);
		list.resize(Number.NaN);
		expect(list.items()[0]).toEqual({ index: 48, start: 1440, size: 30 });
		expect(list.scrollToIndex(Number.NaN, 'start')).toBe(1500);
		expect(list.scrollToIndex(2.5, 'start')).toBe(60);
		expect(new Virtualizer({ count: Number.NaN, itemSize: 30 }).totalSize()).toBe(0);
		expect(new Virtualizer({ count: 3, itemSize: Number.NaN }).totalSize()).toBe(0);
	});
});
