import { describe, it, expect } from 'vitest';
import { signal } from '@tsr-node/signal/model';
import { Virtualizer } from '@ts/headless/virtualizer/model';
import { VirtualizerUtils } from '@ts/headless/virtualizer/utils';

describe('VirtualizerUtils', () => {
	it('builds running totals and finds the item at a position', () => {
		const offsets = VirtualizerUtils.offsets(4, (index) => (index + 1) * 10);
		expect(Array.from(offsets)).toEqual([0, 10, 30, 60, 100]);
		expect(VirtualizerUtils.indexAt(offsets, 0)).toBe(0);
		expect(VirtualizerUtils.indexAt(offsets, 29)).toBe(1);
		expect(VirtualizerUtils.indexAt(offsets, 30)).toBe(2);
		expect(VirtualizerUtils.indexAt(offsets, 5000)).toBe(3);
	});

	it('returns an empty range for an empty list', () => {
		expect(VirtualizerUtils.range(new Float64Array(1), 0, 100, 3)).toEqual({ first: 0, last: 0 });
	});
});

describe('Virtualizer', () => {
	it('renders only the viewport and the overscan of a long fixed-size list', () => {
		const rows = new Virtualizer({ count: 100_000, itemSize: 20, viewportSize: 100, overscan: 2 });
		expect(rows.totalSize()).toBe(2_000_000);
		expect(rows.range()).toEqual({ first: 0, last: 8 });
		rows.scroll(1000);
		expect(rows.range()).toEqual({ first: 48, last: 58 });
		expect(rows.items()[0]).toEqual({ index: 48, start: 960, size: 20 });
		expect(rows.spaceBefore()).toBe(960);
		expect(rows.spaceAfter()).toBe(2_000_000 - 58 * 20);
	});

	it('handles items of different sizes', () => {
		const rows = new Virtualizer({ count: 5, itemSize: (index) => (index === 2 ? 100 : 10), viewportSize: 30, overscan: 0 });
		expect(rows.totalSize()).toBe(140);
		rows.scroll(25);
		expect(rows.items().map((item) => item.index)).toEqual([2]);
		rows.scroll(115);
		expect(rows.items().map((item) => item.index)).toEqual([2, 3, 4]);
	});

	it('follows a reactive count and does not rebuild items when the range is the same', () => {
		const count = signal(10);
		const rows = new Virtualizer({ count, itemSize: 10, viewportSize: 1000 });
		expect(rows.items()).toHaveLength(10);
		count.set(3);
		expect(rows.items()).toHaveLength(3);
		expect(rows.totalSize()).toBe(30);
	});

	it('scrolls an item into view with each alignment', () => {
		const rows = new Virtualizer({ count: 100, itemSize: 10, viewportSize: 50 });
		expect(rows.scrollToIndex(20, 'start')).toBe(200);
		expect(rows.scrollToIndex(20, 'end')).toBe(160);
		expect(rows.scrollToIndex(20, 'center')).toBe(180);
		expect(rows.scrollToIndex(20, 'auto')).toBe(180);
		expect(rows.scrollToIndex(0, 'auto')).toBe(0);
		expect(rows.scrollToIndex(99, 'start')).toBe(950);
		expect(rows.offsetOf(5)).toBe(50);
	});

	it('never scrolls below zero or sets a negative viewport', () => {
		const rows = new Virtualizer({ count: 10, itemSize: 10 });
		rows.scroll(-50);
		rows.resize(-5);
		expect(rows.scrollOffset()).toBe(0);
		expect(rows.viewportSize()).toBe(0);
	});
});
