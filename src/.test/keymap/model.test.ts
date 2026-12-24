import { describe, expect, it, vi } from 'vitest';
import { Keymap } from '@ts/keymap/model';
import { KeymapUtils } from '@ts/keymap/utils';
import { signal } from '@tsr-node/signal/model';

const press = (key: string, code: string, held: Record<string, unknown> = {}) => ({ key, code, preventDefault: vi.fn(), ...held });

describe('KeymapUtils', () => {
	it('reads letters and digits by place and symbols by what they type', () => {
		expect(KeymapUtils.combination(press('å', 'KeyA', { altKey: true }))).toBe('Alt+A');
		expect(KeymapUtils.combination(press('&', 'Digit1', { altKey: true }))).toBe('Alt+1');
		expect(KeymapUtils.combination(press('/', 'Digit7', { ctrlKey: true, shiftKey: true }))).toBe('Ctrl+/');
		expect(KeymapUtils.combination(press('+', 'Equal', { ctrlKey: true, shiftKey: true }))).toBe('Ctrl+Plus');
	});

	it('ignores modifiers alone and AltGr', () => {
		expect(KeymapUtils.combination(press('Control', 'ControlLeft', { ctrlKey: true }))).toBeUndefined();
		expect(KeymapUtils.combination(press('q', 'KeyQ', { ctrlKey: true, altKey: true, getModifierState: () => true }))).toBeUndefined();
	});

	it('normalizes what is written by hand', () => {
		expect(KeymapUtils.normalize('shift + cmd + k')).toBe('Ctrl+Shift+K');
		expect(KeymapUtils.normalize('Ctrl++')).toBe('Ctrl+Plus');
		expect(KeymapUtils.normalize('Alt ArrowLeft')).toBe('Alt+ArrowLeft');
		expect(KeymapUtils.normalize('')).toBe('');
	});

	it('labels keys for each system', () => {
		expect(KeymapUtils.labels('Alt+ArrowLeft')).toEqual(['Alt', '←']);
		expect(KeymapUtils.labels('Ctrl+Space', { apple: true, names: { Space: 'Espaço' } })).toEqual(['⌘', 'Espaço']);
		expect(KeymapUtils.labels('Ctrl+Plus')).toEqual(['Ctrl', '+']);
	});
});

describe('Keymap', () => {
	const create = () => {
		const search = vi.fn();
		const theme = vi.fn();
		const keymap = new Keymap({ actions: { search: { keys: 'ctrl+k', run: search }, theme: { run: theme } }, reserved: ['Ctrl+T'] });
		return { search, theme, keymap };
	};

	it('runs the action of the pressed combination once per press', () => {
		const { keymap, search } = create();
		const event = press('k', 'KeyK', { ctrlKey: true });
		expect(keymap.keydown(event)).toBe(true);
		expect(keymap.keydown({ ...event, repeat: true })).toBe(true);
		expect(keymap.keydown(press('k', 'KeyK'))).toBe(false);
		expect(search).toHaveBeenCalledTimes(1);
		expect(event.preventDefault).toHaveBeenCalledTimes(2);
	});

	it('refuses reserved, incomplete and taken combinations', () => {
		const { keymap } = create();
		expect(keymap.bind('theme', 'Ctrl+T')).toEqual({ reason: 'reserved' });
		expect(keymap.bind('theme', 'J')).toEqual({ reason: 'incomplete' });
		expect(keymap.bind('theme', 'Ctrl+K')).toEqual({ reason: 'taken', by: 'search' });
		expect(keymap.bind('theme', 'F8')).toBeUndefined();
		expect(keymap.combinationOf('theme')).toBe('F8');
	});

	it('keeps only what differs from the standard and restores it', () => {
		const bindings = signal<Readonly<Record<string, string>>>({});
		const run = vi.fn();
		const keymap = new Keymap({ actions: { search: { keys: 'Ctrl+K', run } }, bindings });
		keymap.bind('search', 'Alt+B');
		expect(bindings()).toEqual({ search: 'Alt+B' });
		keymap.bind('search', 'Ctrl+K');
		expect(bindings()).toEqual({});
		keymap.unbind('search');
		expect(keymap.keydown(press('k', 'KeyK', { ctrlKey: true }))).toBe(false);
		keymap.restore();
		expect(keymap.isChanged('search')).toBe(false);
	});

	it('lets the key through while the action is disabled', () => {
		const run = vi.fn();
		const keymap = new Keymap({ actions: { save: { keys: 'Ctrl+S', run, enabled: () => false } } });
		const event = press('s', 'KeyS', { ctrlKey: true });
		expect(keymap.keydown(event)).toBe(false);
		expect(event.preventDefault).not.toHaveBeenCalled();
	});
});
