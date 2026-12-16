import { describe, it, expect } from 'vitest';
import { Cache } from '@ts/cache/model';

describe('limite do cache', () => {
	it('vale também para setBatch', () => {
		const cache = new Cache<number>({ batch: true, maxEntries: 2 });
		cache.setBatch('a||b||c', [1, 2, 3]);
		expect([...cache.keys()]).toEqual(['b', 'c']);
	});

	it('getBatch conta como uso recente', () => {
		const cache = new Cache<number>({ batch: true, maxEntries: 3 });
		cache.set('a', 1);
		cache.set('b', 2);
		cache.set('c', 3);
		cache.getBatch('a||b');
		cache.getBatch('a||b');
		cache.set('d', 4);
		expect(cache.has('a') && cache.has('b')).toBe(true);
		expect(cache.has('c')).toBe(false);
	});
});
