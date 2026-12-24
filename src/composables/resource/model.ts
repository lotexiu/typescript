import { computed } from '@tsr-node/computed/model';
import { effect } from '@tsr-node/effect/model';
import { Signal, signal } from '@tsr-node/signal/model';
import type { TResource, TResourceOptions, TResourceStatus } from './types';

/**
 * Data that loads by itself whenever `request` changes. A newer request aborts the one before it, so answers never arrive out of order and
 * `fetch` stops spending the network. Return `undefined` from `request` to load nothing. To run something on demand, such as saving a form,
 * use `task`.
 * @example
 * const search = resource(() => query() || undefined, async (text, abort) => (await fetch(`/search?q=${encodeURIComponent(text)}`, { signal: abort })).json(), { delay: 250 })
 * search.status() // 'idle' | 'loading' | 'ready' | 'failed'
 */
function resource<Request, T, E = unknown>(
	request: () => Request | undefined,
	load: (request: Request, abort: AbortSignal) => Promise<T>,
	options: TResourceOptions = {}
): TResource<T, E> {
	const data = signal<T | undefined>(undefined);
	const error = signal<E | undefined>(undefined);
	const status = signal<TResourceStatus>('idle');
	const attempts = signal(0);
	const wanted = computed(request);

	const settle = (next: TResourceStatus, answer: T | undefined, failure: E | undefined) =>
		Signal.batch(() => {
			data.set(answer);
			error.set(failure);
			status.set(next);
		});

	const run = async (current: Request, abort: AbortSignal) => {
		try {
			const answer = await load(current, abort);
			if (!abort.aborted) settle('ready', answer, undefined);
		} catch (caught) {
			if (!abort.aborted) settle('failed', Signal.untracked(data), caught as E);
		}
	};

	const stop = effect(() => {
		const current = wanted();
		attempts();
		if (current === undefined) return settle('idle', undefined, undefined);
		const controller = new AbortController();
		const delay = typeof options.delay === 'function' ? Signal.untracked(options.delay) : (options.delay ?? 0);
		status.set('loading');
		const timer = delay > 0 ? setTimeout(() => void run(current, controller.signal), delay) : undefined;
		if (timer === undefined) Signal.untracked(() => void run(current, controller.signal));
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	});

	return {
		data: computed(() => data()),
		error: computed(() => error()),
		status: computed(() => status()),
		loading: computed(() => status() === 'loading'),
		reload: () => attempts.update((count) => count + 1),
		dispose: stop,
	};
}

export { resource };
