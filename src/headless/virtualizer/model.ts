import { Computed, computed } from '@tsr-node/computed/model';
import { Signal, signal } from '@tsr-node/signal/model';
import { TReactive } from '@tsr-node/types';
import { HeadlessUtils } from '../utils';
import { VIRTUALIZER_DEFAULTS } from './declarations';
import { TVirtualAlignment, TVirtualItem, TVirtualRange, TVirtualizerOptions } from './types';
import { VirtualizerUtils } from './utils';

/**
 * Which items of a long list to render: only those in (or near) the viewport, plus the space the others would take.
 * The adapter reports the scroll position and the viewport length; the list renders `items()` between two spacers.
 * @example
 * const rows = new Virtualizer({ count: 100_000, itemSize: 32, viewportSize: 400 })
 * <div onScroll={(event) => rows.scroll(event.currentTarget.scrollTop)} style={{ height: 400, overflow: 'auto' }}>
 *   <div style={{ height: rows.totalSize() }}>{rows.items().map((item) => <Row key={item.index} style={{ position: 'absolute', top: item.start }} />)}</div>
 * </div>
 */
class Virtualizer {
	/** How many items the list has. */
	readonly count: TReactive<number>;
	/** Length of the visible area. */
	readonly viewportSize: Signal<number>;
	/** How far the list is scrolled. */
	readonly scrollOffset: Signal<number>;
	/** Items rendered beyond each edge of the viewport. */
	readonly overscan: number;
	/** Length of the whole list. */
	readonly totalSize: Computed<number>;
	/** The indexes to render. */
	readonly range: Computed<TVirtualRange>;
	/** The items to render with their start and size. */
	readonly items: Computed<readonly TVirtualItem[]>;
	/** Length the items before the rendered ones take. */
	readonly spaceBefore: Computed<number>;
	/** Length the items after the rendered ones take. */
	readonly spaceAfter: Computed<number>;
	readonly #offsets: Computed<Float64Array>;

	/** Sets how far the list is scrolled. */
	readonly scroll = (offset: number): void => {
		if (Number.isFinite(offset)) this.scrollOffset.set(Math.max(0, offset));
	};

	/** Sets the length of the visible area. */
	readonly resize = (size: number): void => {
		if (Number.isFinite(size)) this.viewportSize.set(Math.max(0, size));
	};

	constructor(options: TVirtualizerOptions) {
		this.count = HeadlessUtils.reactive(options.count);
		this.viewportSize = signal(Virtualizer.#whole(options.viewportSize, 0));
		this.scrollOffset = signal(0);
		this.overscan = Math.floor(Virtualizer.#whole(options.overscan, VIRTUALIZER_DEFAULTS.OVERSCAN));
		const { itemSize } = options;
		const sizeOf = typeof itemSize === 'function' ? itemSize : () => itemSize;
		this.#offsets = computed(() => VirtualizerUtils.offsets(Math.floor(Virtualizer.#whole(this.count(), 0)), sizeOf));
		this.totalSize = computed(() => this.#offsets().at(-1) ?? 0);
		this.range = computed(() => VirtualizerUtils.range(this.#offsets(), this.scrollOffset(), this.viewportSize(), this.overscan), (left, right) => left.first === right.first && left.last === right.last);
		this.items = computed(() => {
			const offsets = this.#offsets();
			const { first, last } = this.range();
			return Array.from({ length: last - first }, (_, position) => ({ index: first + position, start: offsets[first + position], size: offsets[first + position + 1] - offsets[first + position] }));
		});
		this.spaceBefore = computed(() => this.#offsets()[this.range().first] ?? 0);
		this.spaceAfter = computed(() => this.totalSize() - (this.#offsets()[this.range().last] ?? 0));
	}

	static #whole(value: number | undefined, fallback: number): number {
		return value === undefined || !Number.isFinite(value) ? fallback : Math.max(0, value);
	}

	/** Where an item starts, as a scroll position. */
	offsetOf(index: number): number {
		const offsets = Signal.untracked(this.#offsets);
		return offsets[Math.min(Math.max(0, index), offsets.length - 1)];
	}

	/** Scrolls so the item is in view (`auto` moves the least, the others pin it to the start, center or end) and returns the new position. */
	scrollToIndex(index: number, alignment: TVirtualAlignment = 'auto'): number {
		if (!Number.isFinite(index)) return Signal.untracked(this.scrollOffset);
		const offsets = Signal.untracked(this.#offsets);
		const clamped = Math.min(Math.max(0, Math.floor(index)), Math.max(0, offsets.length - 2));
		const start = offsets[clamped];
		const size = offsets[clamped + 1] - start;
		const viewport = Signal.untracked(this.viewportSize);
		const current = Signal.untracked(this.scrollOffset);
		const target = {
			start,
			center: start - (viewport - size) / 2,
			end: start + size - viewport,
			auto: start < current ? start : start + size > current + viewport ? start + size - viewport : current,
		}[alignment];
		const limit = Math.max(0, (offsets.at(-1) ?? 0) - viewport);
		const next = Math.min(Math.max(0, target), limit);
		this.scrollOffset.set(next);
		return next;
	}
}

export { Virtualizer };
