import { TVirtualRange } from './types';

/** Arithmetic of rendering only the visible part of a long list. */
class VirtualizerUtils {
	/** Where each item starts, as running totals: entry `index` is the start of item `index`, and the last entry is the total length. */
	static offsets(count: number, sizeOf: (index: number) => number): Float64Array {
		const offsets = new Float64Array(count + 1);
		for (let index = 0; index < count; index += 1) {
			const size = sizeOf(index);
			offsets[index + 1] = offsets[index] + (size > 0 && size < Infinity ? size : 0);
		}
		return offsets;
	}

	/** Index of the item that contains the position (the last one when it is past the end). */
	static indexAt(offsets: Float64Array, position: number): number {
		let low = 0;
		let high = offsets.length - 2;
		while (low < high) {
			const middle = (low + high + 1) >> 1;
			if (offsets[middle] <= position) low = middle;
			else high = middle - 1;
		}
		return Math.max(0, low);
	}

	/** The indexes to render for a scroll position and viewport, with `overscan` extra items on each side. */
	static range(offsets: Float64Array, scrollOffset: number, viewportSize: number, overscan: number): TVirtualRange {
		const count = offsets.length - 1;
		if (count === 0) return { first: 0, last: 0 };
		const first = VirtualizerUtils.indexAt(offsets, Math.max(0, scrollOffset));
		const lastVisible = VirtualizerUtils.indexAt(offsets, Math.max(0, scrollOffset) + Math.max(0, viewportSize));
		return { first: Math.max(0, first - overscan), last: Math.min(count, lastVisible + 1 + overscan) };
	}
}

export { VirtualizerUtils };
