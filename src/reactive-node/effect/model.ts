import { ReactiveNode } from '../model';
import type { TEffectBody, TStopEffect } from '../types';

/**
 * Runs `body` now and again whenever a signal or computed it read changes; unlike `computed`, it may write to signals.
 * A function returned by `body` is its cleanup: it runs before the next run and when the effect stops.
 * Changes made inside `Signal.batch` run it once. An effect that keeps changing what it reads stops with an error
 * after 100 runs in the same update. Returns the function that stops it.
 * @example
 * const query = signal('')
 * const stop = effect(() => {
 * 	const controller = new AbortController()
 * 	search(query(), controller.signal)
 * 	return () => controller.abort()
 * })
 */
function effect(body: TEffectBody): TStopEffect {
	const node = ReactiveNode.effect(body);
	return () => node.stop();
}

export { effect };
