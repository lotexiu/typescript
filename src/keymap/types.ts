import type { TKeyIntent, TWritable } from '@ts/headless/types';

/** The part of a keyboard event a `Keymap` reads. A DOM `KeyboardEvent` fits as is. */
type TKeyCombinationIntent = TKeyIntent & {
	/** The `KeyboardEvent.code` value; letters and digits are read from it, so `Alt+N` works where Alt types another character. */
	readonly code?: string;
	/** True while the key is held down. */
	readonly repeat?: boolean;
	/** Used to tell AltGr, which types characters, from Ctrl+Alt. */
	getModifierState?(key: string): boolean;
};

/** One action of a `Keymap`. */
type TKeymapAction = {
	/** Standard combination, such as `'Ctrl+K'`. Leave out for an action the user may bind but that has no key by default. */
	readonly keys?: string;
	/** What it does. */
	readonly run: () => void;
	/** When false the key press goes on as if nothing were bound to it. Default: always enabled. */
	readonly enabled?: () => boolean;
};

/** Combinations chosen by the user, by action id; an empty text means "no key". */
type TKeymapBindings = Readonly<Record<string, string>>;

/** Options of `Keymap`. */
type TKeymapOptions<Id extends string> = {
	/** The actions, by id. */
	readonly actions: Readonly<Record<Id, TKeymapAction>>;
	/** Where the user's choices are kept: a `signal`, or a `storedSignal` to remember them. Default: a new signal. */
	readonly bindings?: TWritable<TKeymapBindings>;
	/** Combinations that cannot be chosen, such as the browser's own. */
	readonly reserved?: readonly string[];
};

/** Why a combination was refused: `incomplete` (no Ctrl or Alt and not a function key), `reserved`, or `taken` by another action. */
type TKeymapProblem<Id extends string> = { readonly reason: 'incomplete' | 'reserved' } | { readonly reason: 'taken'; readonly by: Id };

/** Options of `KeymapUtils.labels`. */
type TKeyLabelOptions = {
	/** Shows ⌘ and ⌥ instead of Ctrl and Alt. */
	readonly apple?: boolean;
	/** Names for keys, e.g. `{ Space: 'Espaço' }`. */
	readonly names?: Readonly<Record<string, string>>;
};

export type { TKeyCombinationIntent, TKeymapAction, TKeymapBindings, TKeymapOptions, TKeymapProblem, TKeyLabelOptions };
