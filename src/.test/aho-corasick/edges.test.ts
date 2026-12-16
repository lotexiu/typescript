import { describe, it, expect } from 'vitest';
import { AhoCorasick } from '@ts/aho-corasick/model';

describe('AhoCorasick fora do ASCII', () => {
	it('casa padrões com acento e emoji e ignora padrão vazio', () => {
		expect(AhoCorasick.compile('ação', 'ã').scan('uma ação aqui')).toEqual([
			{ patternId: 1, start: 6, end: 7 },
			{ patternId: 0, start: 4, end: 8 },
		]);
		expect(AhoCorasick.compile('🎯').scan('no 🎯')).toEqual([{ patternId: 0, start: 3, end: 5 }]);
		expect(AhoCorasick.compile('', 'b').scan('abc')).toEqual([{ patternId: 1, start: 1, end: 2 }]);
	});
});
