import type { TValueUnsubscribe } from '@ts/subscription/types';

/**
 * Where a `storedSignal` keeps its value. `localStorage` and `sessionStorage` fit as they are; the optional methods let a storage tell about
 * changes made elsewhere and about the last moment to write (`StorageUtils` of `@lotexiu/dom` adds both).
 */
type TStorage = {
	/** The stored text, or `null` when there is none. */
	getItem(key: string): string | null;
	/** Stores the text. */
	setItem(key: string, text: string): void;
	/** Forgets the key. */
	removeItem(key: string): void;
	/** Calls `listener` when the key is changed by someone else, such as another tab. */
	onChange?(key: string, listener: () => void): TValueUnsubscribe;
	/** Calls `listener` when writes can no longer wait, such as when the page closes. */
	onLastChance?(listener: () => void): TValueUnsubscribe;
};

/** Options of `storedSignal`. */
type TStoredSignalOptions<T> = {
	/** Where to keep it. Default: `localStorage`, or nowhere when there is none (a server, a worker). */
	readonly storage?: TStorage;
	/** Whether what was read is still valid; when not, the initial value is used. Stored data may come from an older version of the app. Default: accepts anything. */
	readonly accept?: (stored: unknown) => boolean;
	/** Turns the value into text. Default `JSON.stringify`. */
	readonly serialize?: (value: T) => string;
	/** Turns the text back. Default `JSON.parse`. */
	readonly parse?: (text: string) => unknown;
	/** How long the value must rest before it is written, in milliseconds, so dragging a slider writes once. Default `300`. */
	readonly delay?: number;
};

export type { TStorage, TStoredSignalOptions };
