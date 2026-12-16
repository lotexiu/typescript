import { describe, it, expect } from 'vitest';
import { Listbox } from '@ts/headless/listbox/model';

describe('digitar para pular', () => {
	it('ignora acentos', () => {
		const list = new Listbox({ items: ['Ação', 'Açúcar', 'Beta'] });
		for (const key of 'acuc') list.keydown({ key });
		expect(list.navigation.active()).toBe('Açúcar');
	});
});
