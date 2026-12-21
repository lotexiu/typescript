import { describe, expect, it } from 'vitest';
import { Mask } from '@ts/mask/model';

describe('escape de literal com barra invertida', () => {
	it('letra de regra escapada é literal, não slot', () => {
		const postal = Mask.of<string>(String.raw`\C\E\P 00000-000`);
		expect(postal.apply('12345678')).toBe('CEP 12345-678');
		expect(postal.apply('CEP 12345-678')).toBe('CEP 12345-678');
		expect(postal.unapply('CEP 12345-678')).toBe('12345678');
		expect(postal.valid('CEP 12345-678')).toBe(true);
		expect(postal.valid('12345-678')).toBe(false);
	});

	it('moeda com letras de regra no prefixo', () => {
		const price = Mask.of<string>(String.raw`\U\S$ 000`);
		expect(price.apply('123')).toBe('US$ 123');
		expect(price.apply('US$ 12')).toBe('US$ 12');
		expect(price.unapply('US$ 123')).toBe('123');
	});

	it('dígito, quantificador e barra escapados', () => {
		expect(Mask.of<string>(String.raw`\0 00`).apply('12')).toBe('0 12');
		expect(Mask.of<string>(String.raw`0\?`).apply('1')).toBe('1?');
		expect(Mask.of<string>(String.raw`00\\00`).apply('1234')).toBe('12\\34');
		expect(Mask.of<string>(String.raw`\{00\}`).apply('12')).toBe('{12}');
	});

	it('barra no fim do padrão é uma barra literal', () => {
		expect(Mask.of<string>(String.raw`00\\`).apply('12')).toBe('12\\');
		expect(Mask.of<string>('00\\').apply('12')).toBe('12\\');
	});

	it('o literal escapado que abre o padrão é tratado como prefixo', () => {
		const labeled = Mask.of<string>(String.raw`\A\B-00`);
		expect(labeled.apply('AB-12')).toBe('AB-12');
		expect(labeled.apply('12')).toBe('AB-12');
		expect(labeled.apply('AB-')).toBe('');
	});

	it('padrões sem barra continuam como antes', () => {
		expect(Mask.of<string>('000.000.000-00').apply('12345678909')).toBe('123.456.789-09');
		expect(Mask.of<string>('(00) 0000-0000').apply('1198765432')).toBe('(11) 9876-5432');
	});
});

describe('alternativas: a que o texto completa ganha do empate', () => {
	const cpfFirst = '000.000.000-00||00.000.000/0000-00';
	const cnpjFirst = '00.000.000/0000-00||000.000.000-00';

	it('CPF colado vira CPF em qualquer ordem dos padrões', () => {
		for (const pattern of [cpfFirst, cnpjFirst]) {
			expect(Mask.apply('12345678909', pattern)).toBe('123.456.789-09');
			expect(Mask.apply('123.456.789-09', pattern)).toBe('123.456.789-09');
			expect(Mask.apply('12345678000195', pattern)).toBe('12.345.678/0001-95');
		}
	});

	it('o que não completa nenhum padrão segue preservando o máximo de dado', () => {
		for (const pattern of [cpfFirst, cnpjFirst]) {
			expect(Mask.apply('123456789091', pattern)).toBe('12.345.678/9091');
		}
	});

	it('telefone com 10 dígitos fica no padrão de 10 em qualquer ordem', () => {
		for (const pattern of ['(00) 00000-0000||(00) 0000-0000', '(00) 0000-0000||(00) 00000-0000']) {
			expect(Mask.apply('1198765432', pattern)).toBe('(11) 9876-5432');
			expect(Mask.apply('11987654321', pattern)).toBe('(11) 98765-4321');
			expect(Mask.apply('119', pattern)).toBe(Mask.apply('119', pattern.split('||').reverse().join('||')));
		}
	});
});
