import { describe, it, expect } from 'vitest';
import { Combobox } from '@ts/headless/combobox/model';
import { LayerStack } from '@ts/headless/layer/model';
import { Menu } from '@ts/headless/menu/model';
import { Select } from '@ts/headless/select/model';

describe('Escape fora do topo', () => {
	it('não fecha menu, select nem combobox que estão embaixo de outra camada', () => {
		const layers = new LayerStack();
		const menu = new Menu({ items: ['a'], layers });
		const select = new Select({ items: ['a'], layers });
		const combobox = new Combobox({ items: ['a'], layers });
		const above = new Menu({ items: ['a'], layers });
		menu.show();
		select.show();
		combobox.show();
		above.show();
		expect(menu.keydown({ key: 'Escape' })).toBe(false);
		expect(select.keydown({ key: 'Escape' })).toBe(false);
		expect(combobox.keydown({ key: 'Escape' })).toBe(false);
		expect([menu.value(), select.open(), combobox.open()]).toEqual([true, true, true]);
		expect(above.keydown({ key: 'Escape' })).toBe(true);
		expect(combobox.keydown({ key: 'Escape' })).toBe(true);
	});
});
