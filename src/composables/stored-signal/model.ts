import { FunctionUtils } from '@tsn-function/utils';
import { Signal, signal } from '@tsr-node/signal/model';
import { STORED_SIGNAL_DELAY_MILLISECONDS } from './declarations';
import type { TStorage, TStoredSignalOptions } from './types';

/** A signal that survives a reload. `flush()` writes a pending change now; `forget()` goes back to the initial value and removes the key. */
type StoredSignal<T> = Signal<T> & {
	/** Writes a pending change now instead of waiting. */
	flush(): void;
	/** Goes back to the initial value and removes the key from the storage. */
	forget(): void;
};

function browserStorage(): TStorage | undefined {
	try {
		return (globalThis as { localStorage?: TStorage }).localStorage;
	} catch {
		return undefined;
	}
}

/**
 * A signal kept in `localStorage` (or any `storage` with the same three methods). It reads the stored value on creation, checks it with
 * `accept`, and writes after changes rest for `delay` ms. A full, blocked or missing storage never throws: the signal just stops being kept.
 * `dispose()` writes what is pending and stops.
 * @example
 * const volume = storedSignal('player.volume', 0.8, { accept: (stored) => typeof stored === 'number' })
 * volume.set(0.5)
 */
function storedSignal<T>(key: string, initial: T, options: TStoredSignalOptions<T> = {}): StoredSignal<T> {
	const { storage = browserStorage(), accept = () => true, serialize = JSON.stringify, parse = JSON.parse, delay = STORED_SIGNAL_DELAY_MILLISECONDS } = options;

	const read = (): T => {
		try {
			const text = storage?.getItem(key) ?? null;
			if (text === null) return initial;
			const stored: unknown = parse(text);
			return accept(stored) ? (stored as T) : initial;
		} catch {
			return initial;
		}
	};

	const instance = signal<T>(read()) as StoredSignal<T>;
	const write = FunctionUtils.debounce(() => {
		try {
			storage?.setItem(key, serialize(Signal.untracked(instance)));
		} catch {
			return;
		}
	}, delay);
	let silent = false;
	const setSilently = (value: T) => {
		write.clear();
		silent = true;
		instance.set(value);
		silent = false;
	};
	const stops = [
		instance.subscribe(() => {
			if (!silent) write();
		}),
		storage?.onChange?.(key, () => setSilently(read())),
		storage?.onLastChance?.(() => write.flush()),
	];
	const disposeSignal = instance.dispose.bind(instance);

	instance.flush = () => write.flush();
	instance.forget = () => {
		setSilently(initial);
		try {
			storage?.removeItem(key);
		} catch {
			return;
		}
	};
	instance.dispose = () => {
		write.flush();
		stops.forEach((stop) => stop?.());
		disposeSignal();
	};
	return instance;
}

export { storedSignal };
export type { StoredSignal };
