import { describe, expect, it } from 'vitest';
import { TextField } from '@ts/headless/text-field/model';
import { Mask } from '@ts/mask/model';

describe('literal no início do padrão com dígitos', () => {
	const phone = Mask.of<string>('+55 (00) 00000-0000');

	it('não lê os dígitos do literal como digitados', () => {
		expect(phone.apply('+55 (11')).toBe('+55 (11');
		expect(phone.apply('+55 (11) 98765-4321')).toBe('+55 (11) 98765-4321');
		expect(phone.unapply('+55 (11) 98765-4321')).toBe('11987654321');
		expect(phone.apply('+55 (5')).toBe('+55 (5');
		expect(phone.apply('+55 (55')).toBe('+55 (55');
	});

	it('digitar tecla a tecla não corrompe o valor', () => {
		const field = new TextField({ mask: '+55 (00) 00000-0000' });
		let shown = '';
		const steps: string[] = [];
		for (const typed of ['1', '1', '9', '8', '7', '6', '5', '4', '3', '2', '1']) {
			shown = field.input(shown + typed, (shown + typed).length).text;
			steps.push(shown);
		}
		expect(steps[0]).toBe('+55 (1');
		expect(steps[1]).toBe('+55 (11');
		expect(steps.at(-1)).toBe('+55 (11) 98765-4321');
	});

	it('um 5 digitado num campo vazio é dígito, não começo do prefixo', () => {
		expect(phone.apply('5')).toBe('+55 (5');
		expect(phone.apply('55')).toBe('+55 (55');
	});

	it('o que sobra do prefixo depois de apagar parte dele não vira dígito', () => {
		expect(phone.apply('+')).toBe('');
		expect(phone.apply('+5')).toBe('');
		expect(phone.apply('+55 ')).toBe('');
		expect(phone.apply('+55 (')).toBe('');
		expect(phone.apply('+5 (11')).toBe('+55 (11');
		expect(phone.apply('+55 11')).toBe('+55 (11');
	});

	it('cola com o prefixo e sem os separadores', () => {
		expect(phone.apply('+5511987654321')).toBe('+55 (11) 98765-4321');
	});

	it('aplicar duas vezes dá o mesmo resultado que uma', () => {
		for (const text of ['+55 (11', '+5 (11', '+55 (55) 5', '+5511987654321', '5', '+', '+55 (99) 99999-99999']) {
			const once = phone.apply(text);
			expect(phone.apply(once)).toBe(once);
		}
	});

	it('literal que começa com dígito: o prefixo digitado é o prefixo, o resto é dígito', () => {
		const plan = Mask.of<string>('55-00');
		expect(plan.apply('55-12')).toBe('55-12');
		expect(plan.apply('55-5')).toBe('55-5');
		expect(plan.apply('55-')).toBe('');
		expect(plan.unapply('55-12')).toBe('12');
	});

	it('máscaras com literal sem dígitos continuam como antes', () => {
		const cpf = Mask.of<string>('000.000.000-00');
		expect(cpf.apply('12345678909')).toBe('123.456.789-09');
		const price = Mask.of<string>('R$ 000');
		expect(price.apply('R$ 12')).toBe('R$ 12');
		expect(price.apply('12')).toBe('R$ 12');
		expect(price.apply('R$ ')).toBe('');
	});
});
