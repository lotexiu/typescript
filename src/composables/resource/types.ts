import type { TLazy } from '@tsn-function/types';
import type { Computed } from '@tsr-node/computed/model';

/** `idle`: nothing was asked for. `loading`: the first answer, or the answer to a new request, is on its way. `ready` and `failed`: it arrived or not. */
type TResourceStatus = 'idle' | 'loading' | 'ready' | 'failed';

/** Options of `resource`. */
type TResourceOptions = {
	/** Waits this many milliseconds without a new request before loading, e.g. while someone types. Default `0`. */
	readonly delay?: TLazy<number>;
};

/** What `resource` returns. */
type TResource<T, E = unknown> = {
	/** The last answer. It stays while a new one loads, and is dropped when there is no request. */
	readonly data: Computed<T | undefined>;
	/** What the last load threw, if it failed. */
	readonly error: Computed<E | undefined>;
	/** Where the current request stands. */
	readonly status: Computed<TResourceStatus>;
	/** Whether an answer is on its way. */
	readonly loading: Computed<boolean>;
	/** Loads the current request again. */
	reload(): void;
	/** Aborts and stops following the request. */
	dispose(): void;
};

export type { TResourceStatus, TResourceOptions, TResource };
