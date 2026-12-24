import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resource } from '@ts/composables/resource/model';
import { signal } from '@tsr-node/signal/model';

describe('resource', () => {
	beforeEach(() => void vi.useFakeTimers());
	afterEach(() => void vi.useRealTimers());

	it('loads when the request changes and is idle without one', async () => {
		const query = signal<string | undefined>(undefined);
		const load = vi.fn(async (text: string) => text.toUpperCase());
		const search = resource(() => query(), load);
		expect(search.status()).toBe('idle');
		query.set('ana');
		expect(search.loading()).toBe(true);
		await vi.runAllTimersAsync();
		expect([search.status(), search.data()]).toEqual(['ready', 'ANA']);
		query.set(undefined);
		expect([search.status(), search.data()]).toEqual(['idle', undefined]);
	});

	it('aborts the older request and never shows its answer', async () => {
		const query = signal('slow');
		const aborted: string[] = [];
		const search = resource(
			() => query(),
			(text, abort) =>
				new Promise<string>((resolve) => {
					abort.addEventListener('abort', () => aborted.push(text));
					setTimeout(() => resolve(text), text === 'slow' ? 100 : 10);
				})
		);
		query.set('fast');
		await vi.advanceTimersByTimeAsync(200);
		expect(search.data()).toBe('fast');
		expect(aborted).toEqual(['slow']);
	});

	it('waits for the delay, keeps the old answer while loading and reports failures', async () => {
		const query = signal('one');
		const load = vi.fn(async (text: string) => {
			if (text === 'bad') throw new Error('offline');
			return text;
		});
		const search = resource(() => query(), load, { delay: 50 });
		query.set('two');
		await vi.advanceTimersByTimeAsync(60);
		expect(load).toHaveBeenCalledTimes(1);
		query.set('bad');
		expect([search.status(), search.data()]).toEqual(['loading', 'two']);
		await vi.advanceTimersByTimeAsync(60);
		expect([search.status(), (search.error() as Error).message]).toEqual(['failed', 'offline']);
		query.set('two');
		search.reload();
		await vi.advanceTimersByTimeAsync(60);
		expect(search.status()).toBe('ready');
	});

	it('does not follow what the loader reads and stops when disposed', async () => {
		const query = signal('one');
		const page = signal(1);
		const load = vi.fn(async (text: string) => `${text}${page()}`);
		const search = resource(() => query(), load);
		await vi.runAllTimersAsync();
		page.set(2);
		await vi.runAllTimersAsync();
		expect(load).toHaveBeenCalledTimes(1);
		search.dispose();
		query.set('two');
		expect(load).toHaveBeenCalledTimes(1);
	});
});
