import { TMaybeReactive } from '../types';

/** One row (or column) to render: its place in the list, where it starts and how long it is. */
type TVirtualItem = {
	/** Position in the list. */
	readonly index: number;
	/** Distance from the start of the list. */
	readonly start: number;
	/** Length along the scroll axis. */
	readonly size: number;
};

/** The slice of the list to render; `last` is exclusive. */
type TVirtualRange = {
	/** First index to render. */
	readonly first: number;
	/** One past the last index to render. */
	readonly last: number;
};

/** Where `scrollToIndex` puts the item in the viewport. */
type TVirtualAlignment = 'start' | 'center' | 'end' | 'auto';

/** Options of a `Virtualizer`. */
type TVirtualizerOptions = {
	/** How many items the list has. Static or reactive. */
	readonly count: TMaybeReactive<number>;
	/** Length of every item, or a function of the index for items of different lengths. */
	readonly itemSize: number | ((index: number) => number);
	/** Length of the visible area. Adapters set it from the scroll container. Default `0`. */
	readonly viewportSize?: number;
	/** Items rendered beyond each edge of the viewport. Default `3`. */
	readonly overscan?: number;
};

export type { TVirtualItem, TVirtualRange, TVirtualAlignment, TVirtualizerOptions };
