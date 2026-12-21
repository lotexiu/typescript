import { describe, expect, it } from 'vitest';
import { Mask } from '@ts/mask/model';
import type { MaskFormatter } from '@ts/mask/formatter/model';

const ALPHABET = '0123456789abcXYZ.-/ ()+,';

function seeded(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state * 1664525 + 1013904223) % 4294967296;
		return state / 4294967296;
	};
}

const MASKS: ReadonlyArray<readonly [string, () => MaskFormatter<any>]> = [
	['CPF 000.000.000-00', () => Mask.of<string>('000.000.000-00')],
	['telefone (00) 0000-0000', () => Mask.of<string>('(00) 0000-0000')],
	['CNPJ 00.000.000/0000-00', () => Mask.of<string>('00.000.000/0000-00')],
	['prefixo +55 (00) 00000-0000', () => Mask.of<string>('+55 (00) 00000-0000')],
	['prefixo +1 (000) 000-0000', () => Mask.of<string>('+1 (000) 000-0000')],
	['prefixo que começa com dígito 55-00-00', () => Mask.of<string>('55-00-00')],
	['placa AAA-0000', () => Mask.of<string>('AAA-0000')],
	['CEP com literal escapado', () => Mask.of<string>(String.raw`\C\E\P 00000-000`)],
	['US$ com literal escapado', () => Mask.of<string>(String.raw`\U\S$ 000`)],
	['CPF ou CNPJ', () => Mask.of<string>('000.000.000-00||00.000.000/0000-00')],
	['CNPJ ou CPF', () => Mask.of<string>('00.000.000/0000-00||000.000.000-00')],
	['telefone fixo ou móvel', () => Mask.of<string>('(00) 0000-0000||(00) 00000-0000')],
	['telefone móvel ou fixo', () => Mask.of<string>('(00) 00000-0000||(00) 0000-0000')],
	['data dmy', () => Mask.date({ order: 'dmy' })],
	['número 2 casas', () => Mask.number({ scale: 2, decimal: ',', group: '.' })],
];

describe('aplicar a máscara de novo sobre o que ela produziu não muda nada, mesmo depois de edições bagunçadas', () => {
	for (const [name, create] of MASKS) {
		it(name, () => {
			const formatter = create();
			const random = seeded(7);
			let failures = 0;
			let samples = 0;
			const examples: string[] = [];
			const check = (raw: string, origin: string) => {
				samples += 1;
				const once = formatter.apply(raw);
				const twice = formatter.apply(once);
				if (once !== twice) {
					failures += 1;
					if (examples.length < 3) examples.push(`${origin}: "${raw}" -> "${once}" -> "${twice}"`);
				}
			};
			for (let index = 0; index < 4000; index += 1) {
				const length = Math.floor(random() * 21);
				let raw = '';
				for (let position = 0; position < length; position += 1) raw += ALPHABET[Math.floor(random() * ALPHABET.length)];
				check(raw, 'aleatório');
			}
			for (let index = 0; index < 4000; index += 1) {
				let digits = '';
				const length = Math.floor(random() * 15);
				for (let position = 0; position < length; position += 1) digits += String(Math.floor(random() * 10));
				let shown = formatter.apply(digits);
				for (let edit = 0; edit < 4; edit += 1) {
					const position = Math.floor(random() * (shown.length + 1));
					const kind = random();
					if (kind < 0.35 && shown.length > 0) shown = shown.slice(0, Math.max(0, position - 1)) + shown.slice(position);
					else if (kind < 0.7) shown = shown.slice(0, position) + ALPHABET[Math.floor(random() * 10)] + shown.slice(position);
					else if (kind < 0.85) shown = shown.slice(0, position) + shown.slice(position + Math.floor(random() * 4));
					else shown = shown.slice(0, position) + String(Math.floor(random() * 1e6)) + shown.slice(position);
					check(shown, 'edição');
					shown = formatter.apply(shown);
				}
			}
			expect({ failures, examples }).toEqual({ failures: 0, examples: [] });
		});
	}
});
