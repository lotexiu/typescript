import { HeadlessUtils } from '@ts/headless/utils';
import type { TWritable } from '@ts/headless/types';
import { Computed, computed } from '@tsr-node/computed/model';
import { Signal } from '@tsr-node/signal/model';
import type { TKeyCombinationIntent, TKeymapAction, TKeymapBindings, TKeymapOptions, TKeymapProblem } from './types';
import { KeymapUtils } from './utils';

/**
 * Keyboard shortcuts of an app, that the user can change: which combination runs each action, what is already taken, and a handler for
 * `keydown`. It has no DOM and no texts; show the combinations with `KeymapUtils.labels` and keep the choices by passing a `storedSignal`
 * as `bindings`.
 * @example
 * const keymap = new Keymap({
 * 	actions: { search: { keys: 'Ctrl+K', run: openSearch }, theme: { run: toggleTheme } },
 * 	bindings: storedSignal('app.keys', {}),
 * 	reserved: ['Ctrl+T', 'Ctrl+W'],
 * })
 * window.addEventListener('keydown', keymap.keydown)
 * keymap.bind('theme', 'Ctrl+K') // { reason: 'taken', by: 'search' }
 */
class Keymap<const Id extends string> {
	/** The actions, by id. */
	readonly actions: Readonly<Record<Id, TKeymapAction>>;
	/** The user's choices, only for the actions that were changed. */
	readonly bindings: TWritable<TKeymapBindings>;
	/** Combination of every action that has one. */
	readonly combinations: Computed<ReadonlyMap<string, Id>>;
	readonly #reserved: ReadonlySet<string>;

	/** Runs the action bound to the pressed combination; calls `preventDefault` and returns `true` when there was one. A key held down runs it once. */
	readonly keydown = (event: TKeyCombinationIntent): boolean => {
		if (event.defaultPrevented || event.isDefaultPrevented?.()) return false;
		const id = this.actionFor(event);
		if (id === undefined || this.actions[id].enabled?.() === false) return false;
		event.preventDefault?.();
		if (event.repeat !== true) this.actions[id].run();
		return true;
	};

	constructor(options: TKeymapOptions<Id>) {
		this.actions = options.actions;
		this.bindings = HeadlessUtils.writable<TKeymapBindings>(options.bindings, {});
		this.#reserved = new Set(options.reserved?.map(KeymapUtils.normalize));
		this.combinations = computed(() => {
			const owners = new Map<string, Id>();
			for (const id of Object.keys(this.actions) as Id[]) {
				const combination = this.combinationOf(id);
				if (combination !== '' && !owners.has(combination)) owners.set(combination, id);
			}
			return owners;
		});
	}

	/** Combination of an action, `''` when it has none. Reactive. */
	combinationOf(id: Id): string {
		return KeymapUtils.normalize(this.bindings()[id] ?? this.actions[id].keys ?? '');
	}

	/** Whether the user changed the combination of an action. Reactive. */
	isChanged(id: Id): boolean {
		return this.bindings()[id] !== undefined;
	}

	/** The action an event asks for, without running it. */
	actionFor(event: TKeyCombinationIntent): Id | undefined {
		const combination = KeymapUtils.combination(event);
		return combination === undefined ? undefined : Signal.untracked(this.combinations).get(combination);
	}

	/** Why an action cannot have a combination, or `undefined` when it can. */
	problemWith(id: Id, keys: string): TKeymapProblem<Id> | undefined {
		const combination = KeymapUtils.normalize(keys);
		if (this.#reserved.has(combination)) return { reason: 'reserved' };
		if (!KeymapUtils.isComplete(combination)) return { reason: 'incomplete' };
		const owner = Signal.untracked(this.combinations).get(combination);
		return owner === undefined || owner === id ? undefined : { reason: 'taken', by: owner };
	}

	/** Gives an action another combination, unless there is a problem with it, which is returned. */
	bind(id: Id, keys: string): TKeymapProblem<Id> | undefined {
		const problem = this.problemWith(id, keys);
		if (problem === undefined) this.#write(id, KeymapUtils.normalize(keys));
		return problem;
	}

	/** Leaves an action without a combination. */
	unbind(id: Id): void {
		this.#write(id, '');
	}

	/** Goes back to the standard combination of one action, or of all. */
	restore(id?: Id): void {
		this.bindings.set(id === undefined ? {} : this.#without(id));
	}

	#write(id: Id, combination: string): void {
		const isStandard = combination === KeymapUtils.normalize(this.actions[id].keys ?? '');
		this.bindings.set(isStandard ? this.#without(id) : { ...this.#without(id), [id]: combination });
	}

	#without(id: Id): TKeymapBindings {
		const { [id]: _removed, ...others } = Signal.untracked(this.bindings) as Record<string, string>;
		return others;
	}
}

export { Keymap };
