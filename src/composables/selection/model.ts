import { signal } from '@tsr-node/signal/model';
import { TSelection } from './types';
import { INTERNAL } from '@tsn-object/declarations';
import { computed, Computed } from '@tsr-node/computed/model';

/** A reactive set of selected values, read as an array. */
type Selection<T> = Computed<T[]> & {
	/** Number of selected values. */
	size: Computed<number>;
	isEmpty: Computed<boolean>;
	has: (...values: T[]) => boolean;
	/** Replaces the whole selection (a single notification). */
	set: (values: Iterable<T>) => void;
	select: (...values: T[]) => void;
	deselect: (...values: T[]) => void;
	toggle: (...values: T[]) => void;
	clear: () => void;
};
/** Methods shared by every instance (assigned to each one) and the `instanceof` check. */
const Selection = {
	has<T>(this: TSelection<T>, ...values: T[]): boolean {
		const valueSet = this[INTERNAL]();
		return values.every((value) => valueSet.has(value));
	},

	select<T>(this: TSelection<T>, ...values: T[]): void {
		const internal = this[INTERNAL];
		const previousSize = internal().size;
		values.forEach((value) => internal().add(value));
		if (internal().size !== previousSize) internal.notify();
	},

	deselect<T>(this: TSelection<T>, ...values: T[]): void {
		const internal = this[INTERNAL];
		const previousSize = internal().size;
		values.forEach((value) => internal().delete(value));
		if (internal().size !== previousSize) internal.notify();
	},

	toggle<T>(this: TSelection<T>, ...values: T[]): void {
		const internal = this[INTERNAL];
		values.forEach((value) => {
			if (internal().has(value)) {
				internal().delete(value);
			} else {
				internal().add(value);
			}
		});
		internal.notify();
	},

	set<T>(this: TSelection<T>, values: Iterable<T>): void {
		const internal = this[INTERNAL];
		const next = [...new Set(values)];
		const previous = [...internal()];
		if (next.length === previous.length && next.every((value, index) => Object.is(value, previous[index]))) return;
		internal().clear();
		next.forEach((value) => internal().add(value));
		internal.notify();
	},

	clear<T>(this: TSelection<T>): void {
		const internal = this[INTERNAL];
		if (internal().size === 0) return;
		internal().clear();
		internal.notify();
	},
};

const { has, select, deselect, toggle, set, clear } = Selection;

/** Creates a `Selection`, optionally with initial values. */
function selection<T>(initial: Iterable<T> = []): Selection<T> {
	const internal = signal<Set<T>>(new Set([...initial]));
	const instance = computed<T[]>(() => [...internal()]) as TSelection<T>;
	instance.has = has;
	instance.select = select;
	instance.deselect = deselect;
	instance.toggle = toggle;
	instance.set = set;
	instance.clear = clear;
	instance.size = computed(() => internal().size);
	instance.isEmpty = computed(() => internal().size === 0);
	instance[INTERNAL] = internal;
	return instance;
}

export { Selection, selection };
