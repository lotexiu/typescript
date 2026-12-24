import { APPLE_SYMBOLS, FUNCTION_KEY, KEYS_THAT_ARE_NOT_COMBINATIONS, KEY_SYMBOLS, MODIFIERS, MODIFIER_ALIASES } from './declarations';
import type { TKeyCombinationIntent, TKeyLabelOptions } from './types';

/**
 * Key combinations as text, always written the same way: `Ctrl`, `Alt`, `Shift` and the key, joined by `+` (`'Ctrl+Shift+K'`, `'Alt+ArrowLeft'`,
 * `'Ctrl+/'`). Command counts as `Ctrl`, so one combination serves every system.
 */
class KeymapUtils {
	/**
	 * The combination being pressed, or `undefined` for a modifier alone and for AltGr. Letters, and digits without Shift, are read by their
	 * place on the keyboard; symbols by what they type, without `Shift`, because each layout puts them on another key.
	 */
	static combination(event: TKeyCombinationIntent): string | undefined {
		if (KEYS_THAT_ARE_NOT_COMBINATIONS.includes(event.key) || event.getModifierState?.('AltGraph') === true) return undefined;
		const key = KeymapUtils.#keyOf(event);
		const isSymbol = key === 'Plus' || (key.length === 1 && !/[A-Z0-9]/.test(key));
		const held = { Ctrl: event.ctrlKey === true || event.metaKey === true, Alt: event.altKey === true, Shift: event.shiftKey === true && !isSymbol };
		return [...MODIFIERS.filter((modifier) => held[modifier]), key].join('+');
	}

	/** Writes a combination typed by hand in the standard form: `'shift + ctrl + k'` gives `'Ctrl+Shift+K'`. */
	static normalize(combination: string): string {
		const words = combination.replace(/\+\s*\+\s*$/, '+Plus').split(/[+\s]+/).filter((word) => word !== '');
		const modifiers = new Set<string>();
		let key = '';
		for (const word of words) {
			const modifier = MODIFIER_ALIASES[word.toLowerCase()];
			if (modifier === undefined) key = word.length === 1 ? word.toUpperCase() : word;
			else modifiers.add(modifier);
		}
		return [...MODIFIERS.filter((modifier) => modifiers.has(modifier)), key].filter((part) => part !== '').join('+');
	}

	/** The keys of a combination, in order; empty for no combination. */
	static parts(combination: string): readonly string[] {
		return combination === '' ? [] : combination.split('+');
	}

	/**
	 * The keys as they are printed on a keyboard, ready for one `<kbd>` each.
	 * @example
	 * KeymapUtils.labels('Alt+ArrowLeft') // ['Alt', '←']
	 */
	static labels(combination: string, options: TKeyLabelOptions = {}): readonly string[] {
		return KeymapUtils.parts(combination).map((part) => options.names?.[part] ?? (options.apple ? APPLE_SYMBOLS[part] : undefined) ?? KEY_SYMBOLS[part] ?? part);
	}

	/** Whether a combination is safe to listen to everywhere: it has Ctrl or Alt, or is a function key, so it never takes a letter from a text field. */
	static isComplete(combination: string): boolean {
		const parts = KeymapUtils.parts(combination);
		return parts.includes('Ctrl') || parts.includes('Alt') || FUNCTION_KEY.test(parts.at(-1) ?? '');
	}

	static #keyOf({ key, code, shiftKey }: TKeyCombinationIntent): string {
		const physical = (shiftKey ? /^Key(.)$/ : /^(?:Key|Digit)(.)$/).exec(code ?? '')?.[1];
		if (physical !== undefined) return physical;
		if (key === ' ') return 'Space';
		if (key === '+') return 'Plus';
		return key.length === 1 ? key.toUpperCase() : key;
	}
}

export { KeymapUtils };
