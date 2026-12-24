/** @internal */
const MODIFIERS = ['Ctrl', 'Alt', 'Shift'] as const;

/** @internal */
const MODIFIER_ALIASES: Readonly<Record<string, string>> = { ctrl: 'Ctrl', control: 'Ctrl', cmd: 'Ctrl', command: 'Ctrl', meta: 'Ctrl', mod: 'Ctrl', alt: 'Alt', option: 'Alt', shift: 'Shift' };

/** @internal */
const KEYS_THAT_ARE_NOT_COMBINATIONS: readonly string[] = ['Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'Dead', 'Unidentified', 'Process'];

/** @internal */
const KEY_SYMBOLS: Readonly<Record<string, string>> = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Escape: 'Esc', PageUp: 'Page Up', PageDown: 'Page Down', Plus: '+' };

/** @internal */
const APPLE_SYMBOLS: Readonly<Record<string, string>> = { Ctrl: '⌘', Alt: '⌥', Shift: '⇧' };

/** @internal */
const FUNCTION_KEY = /^F\d{1,2}$/;

export { MODIFIERS, MODIFIER_ALIASES, KEYS_THAT_ARE_NOT_COMBINATIONS, KEY_SYMBOLS, APPLE_SYMBOLS, FUNCTION_KEY };
