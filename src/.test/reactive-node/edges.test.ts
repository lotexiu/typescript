import { describe, it, expect } from 'vitest';
import { computed } from '@tsr-node/computed/model';
import { signal } from '@tsr-node/signal/model';
import { Dialog } from '@ts/headless/dialog/model';
import { LayerStack } from '@ts/headless/layer/model';
import { Menu } from '@ts/headless/menu/model';

describe('dispose', () => {
	it('não desliga quem ainda depende do nó nem apaga dependentes novos', () => {
		const source = signal(1);
		const doubled = computed(() => source() * 2);
		const seen: number[] = [];
		const stop = computed(() => doubled() + 1).subscribe((value) => seen.push(value));
		doubled.dispose();
		source.set(2);
		expect(seen).toEqual([5]);
		stop();
		const later: number[] = [];
		doubled.subscribe((value) => later.push(value));
		source.set(3);
		expect(later).toEqual([6]);
	});

	it('descartar um dependente antigo depois do dispose mantém os vivos', () => {
		const source = signal(1);
		const first = computed(() => source() + 1);
		const stopFirst = first.subscribe(() => undefined);
		source.dispose();
		const seen: number[] = [];
		computed(() => source() + 2).subscribe((value) => seen.push(value));
		stopFirst();
		source.set(5);
		expect(seen).toEqual([7]);
	});
});

describe('computed que lança', () => {
	it('volta a notificar quando a causa passa, inclusive através de outro computed', () => {
		const source = signal(1);
		const risky = computed(() => {
			if (source() === 2) throw new Error('dois');
			return source();
		});
		const wrapped = computed(() => risky() * 10);
		const seen: number[] = [];
		wrapped.subscribe((value) => seen.push(value));
		expect(() => source.set(2)).toThrow('dois');
		expect(() => wrapped()).toThrow('dois');
		source.set(3);
		expect(seen).toEqual([30]);
		expect(wrapped()).toBe(30);
	});
});

describe('escape com controles aninhados', () => {
	it('respeita o evento sintético que só informa por isDefaultPrevented', () => {
		const layers = new LayerStack();
		const dialog = new Dialog({ layers });
		const menu = new Menu({ items: ['a'], layers });
		dialog.show();
		menu.show();
		let prevented = false;
		const event = { key: 'Escape', defaultPrevented: false, isDefaultPrevented: () => prevented, preventDefault: () => (prevented = true) };
		menu.keydown(event);
		dialog.keydown(event);
		expect(menu.value()).toBe(false);
		expect(dialog.value()).toBe(true);
	});
});
