import { describe, it, expect, vi } from 'vitest';
import { Menu } from '@ts/headless/menu/model';
import { LayerStack } from '@ts/headless/layer/model';
import { signal } from '@tsr-node/signal/model';

const actions = [
	{ value: 'new', label: 'New file' },
	{ value: 'open', label: 'Open…' },
	{ value: 'save', label: 'Save', disabled: true },
	{ value: 'quit', label: 'Quit' },
];

describe('Menu', () => {
	it('opens from the trigger with the first or the last item highlighted', () => {
		const menu = new Menu({ items: actions, layers: new LayerStack() });
		menu.keydown({ key: 'ArrowUp' });
		expect(menu.value()).toBe(true);
		expect(menu.navigation.active()).toBe('quit');
		menu.hide();
		menu.keydown({ key: 'Enter' });
		expect(menu.navigation.active()).toBe('new');
	});

	it('activates the highlighted item, calls onAction and closes', () => {
		const onAction = vi.fn();
		const menu = new Menu({ items: actions, onAction, layers: new LayerStack() });
		menu.show();
		menu.keydown({ key: 'ArrowDown' });
		menu.keydown({ key: 'ArrowDown' });
		expect(menu.navigation.active()).toBe('quit');
		menu.keydown({ key: 'Enter' });
		expect(onAction).toHaveBeenCalledWith('quit', actions[3]);
		expect(menu.lastAction()).toBe('quit');
		expect(menu.value()).toBe(false);
	});

	it('ignores disabled items, jumps by typing and stays open when closeOnAction is false', () => {
		const menu = new Menu({ items: actions, closeOnAction: false, layers: new LayerStack() });
		menu.show();
		expect(menu.activate('save')).toBe(false);
		menu.keydown({ key: 'o' });
		expect(menu.navigation.active()).toBe('open');
		menu.activate('open');
		expect(menu.value()).toBe(true);
	});

	it('closes on Tab without preventing the focus move', () => {
		const menu = new Menu({ items: actions, layers: new LayerStack() });
		menu.show();
		expect(menu.keydown({ key: 'Tab' })).toBe(false);
		expect(menu.value()).toBe(false);
	});

	it('describes trigger, menu and items', () => {
		const menu = new Menu({ items: actions, id: 'file', layers: new LayerStack() });
		menu.show();
		expect(menu.parts.trigger()).toMatchObject({ 'aria-haspopup': 'menu', 'aria-expanded': 'true', 'aria-controls': 'file-menu' });
		expect(menu.parts.menu()).toMatchObject({ role: 'menu', 'aria-labelledby': 'file', 'aria-activedescendant': 'file-item-0' });
		expect(menu.parts.item('save')).toMatchObject({ role: 'menuitem', 'aria-disabled': 'true' });
	});
});

describe('Menu typing', () => {
	it('infers the key from the items even with an untyped onAction', () => {
		const received: string[] = [];
		const menu = new Menu({ items: [{ value: 'copy', label: 'Copy' }], onAction: (key) => received.push(key), layers: new LayerStack() });
		menu.show();
		menu.activate('copy');
		expect(received).toEqual(['copy']);
	});
});

describe('Menu with submenus', () => {
	type TEntry = { readonly id: string; readonly label: string; readonly disabled?: boolean; readonly items?: readonly TEntry[] };
	const tree: readonly TEntry[] = [
		{ id: 'open', label: 'Open' },
		{ id: 'new', label: 'New', items: [{ id: 'file', label: 'File' }, { id: 'more', label: 'More', items: [{ id: 'deep', label: 'Deep' }] }] },
		{ id: 'share', label: 'Share', disabled: true, items: [{ id: 'mail', label: 'Mail' }] },
		{ id: 'quit', label: 'Quit' },
	];
	const create = (onAction?: (key: string, item: TEntry) => void, direction?: 'ltr' | 'rtl') => new Menu({ items: tree, children: (item) => item.items, onAction, direction, layers: new LayerStack() });
	const keys = (menu: Menu<TEntry, string>, ...pressed: readonly string[]) => pressed.forEach((key) => menu.keydown({ key }));

	it('walks into and out of submenus with the keyboard, always through the root', () => {
		const onAction = vi.fn();
		const menu = create(onAction);
		menu.show();
		keys(menu, 'ArrowDown', 'ArrowRight');
		const submenu = menu.openSubmenu()!;
		expect([submenu.parentKey, submenu.navigation.active()]).toEqual(['new', 'file']);
		expect(menu.parts.menu()).toMatchObject({ 'aria-activedescendant': submenu.itemId('file'), 'aria-owns': submenu.menuId });
		keys(menu, 'ArrowDown', 'Enter');
		expect(submenu.openSubmenu()?.navigation.active()).toBe('deep');
		keys(menu, 'ArrowLeft');
		expect(submenu.openSubmenu()).toBeUndefined();
		expect(submenu.navigation.active()).toBe('more');
		keys(menu, 'Escape');
		expect(menu.openSubmenu()).toBeUndefined();
		expect(menu.value()).toBe(true);
		keys(menu, 'ArrowRight', 'Enter');
		expect(onAction).toHaveBeenCalledExactlyOnceWith('file', { id: 'file', label: 'File' });
		expect([menu.value(), menu.lastAction()]).toEqual([false, 'file']);
	});

	it('swaps the arrows in right-to-left', () => {
		const menu = create(undefined, 'rtl');
		menu.show();
		keys(menu, 'ArrowDown', 'ArrowLeft');
		expect(menu.openSubmenu()?.parentKey).toBe('new');
		keys(menu, 'ArrowRight');
		expect(menu.openSubmenu()).toBeUndefined();
	});

	it('opens under a resting pointer and survives crossing other items', () => {
		vi.useFakeTimers();
		const menu = create();
		menu.show();
		menu.hover('new');
		expect(menu.openSubmenu()).toBeUndefined();
		vi.advanceTimersByTime(200);
		const submenu = menu.openSubmenu()!;
		expect(submenu.navigation.active()).toBeUndefined();
		menu.hover('quit');
		vi.advanceTimersByTime(50);
		submenu.hover('file');
		vi.advanceTimersByTime(500);
		expect(menu.openSubmenu()).toBe(submenu);
		expect(menu.navigation.active()).toBe('new');
		menu.hover('quit');
		vi.advanceTimersByTime(200);
		expect(menu.openSubmenu()).toBeUndefined();
		vi.useRealTimers();
	});

	it('never opens a disabled submenu, describes the items and closes everything from outside', () => {
		const menu = create();
		menu.show();
		expect(menu.activate('share')).toBe(false);
		expect(menu.showSubmenu('share')).toBe(false);
		expect(menu.parts.item('open')['aria-haspopup']).toBeUndefined();
		menu.activate('new');
		expect(menu.parts.item('new')).toMatchObject({ 'aria-haspopup': 'menu', 'aria-expanded': 'true', 'data-highlighted': '' });
		expect(menu.openMenuIds()).toEqual([menu.menuId, menu.openSubmenu()!.menuId]);
		expect(menu.interactOutside()).toBe(true);
		expect([menu.value(), menu.openSubmenu()]).toEqual([false, undefined]);
	});

	it('describes items that turn something on and off', () => {
		const grid = signal(true);
		const menu = new Menu({ items: ['grid', 'quit'], checked: (item) => (item === 'grid' ? grid() : undefined), layers: new LayerStack() });
		expect(menu.parts.item('grid')).toMatchObject({ role: 'menuitemcheckbox', 'aria-checked': 'true' });
		grid.set(false);
		expect(menu.parts.item('grid')['aria-checked']).toBe('false');
		expect(menu.parts.item('quit')).toMatchObject({ role: 'menuitem', 'aria-checked': undefined });
	});

	it('lets an overlay opened from it be dismissed first', () => {
		const layers = new LayerStack();
		const menu = new Menu({ items: tree, children: (item) => item.items, layers });
		menu.show();
		menu.showSubmenu('new');
		layers.push('dialog');
		expect(menu.keydown({ key: 'Escape' })).toBe(false);
		expect(menu.openSubmenu()).toBeDefined();
	});
});
