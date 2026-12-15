import { Computed, computed } from '@tsr-node/computed/model';
import { Signal, signal } from '@tsr-node/signal/model';
import { DEFAULT_SERIES_CAPACITY } from './declarations';
import { TSeriesSummary } from './types';
import { SeriesUtils } from './utils';

/**
 * The last samples of a measurement (frame time, memory, a counter), oldest first, in a ring: pushing past the capacity drops the oldest.
 * Reading `values()` or `summary()` inside a computed or a component follows every push.
 * @example
 * const frameTime = new Series(120)
 * frameTime.push(16.6)
 * frameTime.summary().p95
 */
class Series {
	/** Most samples kept. */
	readonly capacity: number;
	/** The samples, oldest first. A new array on every change. */
	readonly values: Computed<readonly number[]>;
	/** Statistics of the samples. */
	readonly summary: Computed<TSeriesSummary>;
	/** The newest sample, `undefined` while empty. */
	readonly latest: Computed<number | undefined>;
	readonly #samples: Float64Array;
	readonly #changes: Signal<number>;
	#start = 0;
	#size = 0;

	constructor(capacity: number = DEFAULT_SERIES_CAPACITY) {
		this.capacity = Math.max(1, Math.floor(capacity));
		this.#samples = new Float64Array(this.capacity);
		this.#changes = signal(0);
		this.values = computed(() => {
			this.#changes();
			const firstLength = Math.min(this.#size, this.capacity - this.#start);
			return [...this.#samples.subarray(this.#start, this.#start + firstLength), ...this.#samples.subarray(0, this.#size - firstLength)];
		});
		this.summary = computed(() => SeriesUtils.summary(this.values()));
		this.latest = computed(() => this.values().at(-1));
	}

	/** Adds a sample, dropping the oldest when full. */
	push(value: number): void {
		if (this.#size < this.capacity) {
			this.#samples[(this.#start + this.#size) % this.capacity] = value;
			this.#size += 1;
		} else {
			this.#samples[this.#start] = value;
			this.#start = (this.#start + 1) % this.capacity;
		}
		this.#changes.update((count) => count + 1);
	}

	/** Drops every sample. */
	clear(): void {
		this.#start = 0;
		this.#size = 0;
		this.#changes.update((count) => count + 1);
	}
}

export { Series };
