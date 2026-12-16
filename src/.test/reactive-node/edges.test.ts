import { describe, it, expect } from 'vitest';
import { computed } from '@tsr-node/computed/model';
import { Signal, signal } from '@tsr-node/signal/model';
import { Dialog } from '@ts/headless/dialog/model';
import { LayerStack } from '@ts/headless/layer/model';
import { Menu } from '@ts/headless/menu/model';
import { WindowFrame } from '@ts/headless/window-frame/model';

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

describe('computed que passa a ler um nó que já lança', () => {
	it('se recupera quando a causa passa', () => {
		const source = signal(2);
		const enabled = signal(false);
		const risky = computed(() => {
			if (source() === 2) throw new Error('dois');
			return source();
		});
		const chosen = computed(() => (enabled() ? risky() : 0));
		const seen: number[] = [];
		chosen.subscribe((value) => seen.push(value));
		expect(() => enabled.set(true)).toThrow('dois');
		source.set(3);
		expect(seen).toEqual([3]);
	});

	it('se recupera quando o erro foi capturado dentro do próprio cálculo', () => {
		const source = signal(2);
		const risky = computed(() => {
			if (source() === 2) throw new Error('dois');
			return source();
		});
		const safe = computed(() => {
			try {
				return risky();
			} catch {
				return -1;
			}
		});
		const seen: number[] = [];
		safe.subscribe((value) => seen.push(value));
		expect(safe()).toBe(-1);
		source.set(3);
		expect(seen).toEqual([3]);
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

describe('limites que encolhem', () => {
	it('a janela é reencaixada quando a área diminui', () => {
		const bounds = signal({ x: 0, y: 0, width: 1000, height: 800 });
		const frame = new WindowFrame({ bounds, value: { x: 700, y: 500, width: 280, height: 200 } });
		bounds.set({ x: 0, y: 0, width: 500, height: 400 });
		expect(frame.value()).toEqual({ x: 220, y: 200, width: 280, height: 200 });
		frame.dispose();
		bounds.set({ x: 0, y: 0, width: 300, height: 300 });
		expect(frame.value()).toEqual({ x: 220, y: 200, width: 280, height: 200 });
	});
});

describe('escrita durante o cálculo', () => {
	it('o computed continua notificando depois de escrever num signal via untracked', () => {
		const source = signal(1);
		const mirror = signal(0);
		const derived = computed(() => {
			const value = source();
			Signal.untracked(() => mirror.set(value));
			return value + mirror();
		});
		const seen: number[] = [];
		derived.subscribe((value) => seen.push(value));
		source.set(2);
		source.set(3);
		expect(seen.at(-1)).toBe(6);
	});
});
