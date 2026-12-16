import { describe, it, expect } from 'vitest';
import { Mask } from '@ts/mask/model';

describe('máscara sem teto de repetição', () => {
	it('valida padrões com {n,} e *, inclusive no preset integer', () => {
		expect(Mask.of('integer').valid('123')).toBe(true);
		expect(Mask.of('integer').valid('')).toBe(false);
		expect(Mask.valid('ABC', 'A{1,}')).toBe(true);
		expect(Mask.valid('123', '0*')).toBe(true);
		expect(Mask.valid('1', '0{2,}')).toBe(false);
	});
});

describe('números muito grandes', () => {
	it('não viram notação de expoente', () => {
		expect(Mask.number({ scale: 2, decimal: ',' }).format(1e21)).toBe('1000000000000000000000,00');
		expect(Mask.of<number>('integer').format(1e21)).toBe('1000000000000000000000');
	});
});

describe('configuração inválida', () => {
	it('lança em vez de travar ou apagar o dado', () => {
		expect(() => Mask.number({ scale: 2, decimal: ',', group: '.', groupSize: 0 })).toThrow(RangeError);
		expect(() => Mask.number({ scale: 2, decimal: ',', group: '.', groupSize: -1 })).toThrow(RangeError);
		expect(() => Mask.number({ scale: Number.NaN, decimal: ',' })).toThrow(RangeError);
	});
});

describe('cursor depois de apagar', () => {
	it('não volta para antes do literal', () => {
		const formatter = Mask.of('(00) 00000');
		expect(formatter.caret('(12) 45', 5)).toBe(5);
		expect(formatter.caret('(2) 45', 1)).toBe(1);
		expect(formatter.caret('123', 3)).toBe(6);
	});
});
