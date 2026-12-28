import { Computed, computed } from '@tsr-node/computed/model';
import { Signal, signal } from '@tsr-node/signal/model';
import { TReactive } from '@tsr-node/types';
import { TValueUnsubscribe } from '@ts/subscription/types';
import { TLayerEntry } from './types';

/**
 * Order in which overlays (dialogs, menus, popovers, open selects) were opened. Only the topmost one reacts to
 * Escape or to a click outside, so closing a menu inside a dialog never closes the dialog too.
 * Controls register themselves in `LayerStack.shared` unless given another stack.
 *
 * An overlay created already open only takes its place when its content is drawn (`enter`), so a control that was created and
 * thrown away, as React's StrictMode does, never stays above the others.
 */
class LayerStack {
	/** The stack every overlay uses by default. */
	static readonly shared = new LayerStack();

	readonly #entries: Signal<readonly TLayerEntry[]> = signal<readonly TLayerEntry[]>([]);
	/** Ids of the open layers, oldest first. */
	readonly layers: Computed<readonly string[]> = computed(() => this.#entries().flatMap(({ id, waiting }) => (waiting ? [] : [id])));
	/** Id of the most recently opened layer, if any. */
	readonly top: Computed<string | undefined> = computed(() => this.layers().at(-1));

	/** Puts `id` on top (moving it if already there). */
	push(id: string): void {
		this.#push(id, this.#find(id)?.open);
	}

	/** Puts `id` on top when it was created already open and nobody had drawn it yet. Does nothing otherwise. */
	enter(id: string): void {
		if (this.#find(id)?.waiting) Signal.untracked(() => this.push(id));
	}

	/** Takes `id` out of the stack. */
	remove(id: string): void {
		if (this.#find(id) !== undefined) this.#entries.set(this.#without(id));
	}

	/** Whether `id` is the topmost layer. Controls sharing one open state count as the same layer. Reactive. */
	isTop(id: string): boolean {
		const entries = this.#entries();
		const position = entries.findIndex((entry) => entry.id === id);
		if (position === -1) return false;
		const { open } = entries[position];
		return entries.slice(position + 1).every((above) => above.waiting || (open !== undefined && above.open === open));
	}

	/** Keeps `id` in the stack while `open` is true. Returns the function that stops tracking (and removes it). */
	track(id: string, open: TReactive<boolean>): TValueUnsubscribe {
		if (Signal.untracked(open)) this.#entries.set([...this.#without(id), { id, open, waiting: true }]);
		const unsubscribe = open.subscribe((isOpen) => (isOpen ? this.#push(id, open) : this.remove(id)));
		return () => {
			unsubscribe();
			this.remove(id);
		};
	}

	#push(id: string, open: TReactive<boolean> | undefined): void {
		this.#entries.set([...this.#without(id), { id, open, waiting: false }]);
	}

	#find(id: string): TLayerEntry | undefined {
		return Signal.untracked(this.#entries).find((entry) => entry.id === id);
	}

	#without(id: string): readonly TLayerEntry[] {
		return Signal.untracked(this.#entries).filter((entry) => entry.id !== id);
	}
}

export { LayerStack };
