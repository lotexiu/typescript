import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { storedSignal } from '@ts/composables/stored-signal/model';
import type { TStorage } from '@ts/composables/stored-signal/types';

const memory = (initial: Record<string, string> = {}) => {
	const texts = new Map(Object.entries(initial));
	const storage = { getItem: (key: string) => texts.get(key) ?? null, setItem: vi.fn((key: string, text: string) => void texts.set(key, text)), removeItem: (key: string) => void texts.delete(key) };
	return { texts, storage };
};

describe('storedSignal', () => {
	beforeEach(() => void vi.useFakeTimers());
	afterEach(() => void vi.useRealTimers());

	it('reads what is stored and refuses what is not valid', () => {
		const { storage } = memory({ volume: '0.5', broken: '{', old: '"loud"' });
		const accept = (stored: unknown) => typeof stored === 'number';
		expect(storedSignal('volume', 1, { storage, accept })()).toBe(0.5);
		expect(storedSignal('broken', 1, { storage, accept })()).toBe(1);
		expect(storedSignal('old', 1, { storage, accept })()).toBe(1);
	});

	it('writes once after the changes rest', () => {
		const { storage, texts } = memory();
		const volume = storedSignal('volume', 0, { storage });
		for (let value = 1; value <= 5; value += 1) volume.set(value);
		expect(storage.setItem).not.toHaveBeenCalled();
		vi.advanceTimersByTime(300);
		expect(storage.setItem).toHaveBeenCalledTimes(1);
		expect(texts.get('volume')).toBe('5');
	});

	it('writes what is pending on flush, last chance and dispose', () => {
		const { storage, texts } = memory();
		let lastChance = () => {};
		const observed: TStorage = { ...storage, onLastChance: (listener) => ((lastChance = listener), () => {}) };
		const volume = storedSignal('volume', 0, { storage: observed });
		volume.set(1);
		volume.flush();
		expect(texts.get('volume')).toBe('1');
		volume.set(2);
		lastChance();
		expect(texts.get('volume')).toBe('2');
		volume.set(3);
		volume.dispose();
		expect(texts.get('volume')).toBe('3');
	});

	it('follows another writer without writing back', () => {
		const { storage, texts } = memory();
		let changed = () => {};
		const volume = storedSignal('volume', 0, { storage: { ...storage, onChange: (_key, listener) => ((changed = listener), () => {}) } });
		texts.set('volume', '7');
		changed();
		vi.advanceTimersByTime(500);
		expect(volume()).toBe(7);
		expect(storage.setItem).not.toHaveBeenCalled();
	});

	it('forgets the key and goes back to the start', () => {
		const { storage, texts } = memory({ volume: '4' });
		const volume = storedSignal('volume', 1, { storage });
		volume.set(9);
		volume.forget();
		vi.advanceTimersByTime(500);
		expect([volume(), texts.has('volume')]).toEqual([1, false]);
	});

	it('works without a storage and with one that throws', () => {
		const refuse = () => {
			throw new Error('blocked');
		};
		const volume = storedSignal('volume', 1, { storage: { getItem: refuse, setItem: refuse, removeItem: refuse } });
		volume.set(2);
		expect(() => vi.advanceTimersByTime(500)).not.toThrow();
		expect(volume()).toBe(2);
		expect(storedSignal('volume', 3)()).toBe(3);
	});
});
