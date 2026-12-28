import { Computed, computed } from '@tsr-node/computed/model';
import { Signal, signal } from '@tsr-node/signal/model';
import { TDefaultKey } from '../collection/types';
import { KEYS } from '../declarations';
import { LayerStack } from '../layer/model';
import { ListControl } from '../list-control/model';
import { TAttributes, TKeyIntent } from '../types';
import { HeadlessUtils } from '../utils';
import { SUBMENU_DELAY_MILLISECONDS } from './declarations';
import { TMenuOptions } from './types';

/**
 * A button that opens a list of actions (the APG "menu button"). `value` is whether the menu is open; activating an
 * item calls `onAction` and records it in `lastAction`.
 *
 * With `children`, an item opens a submenu instead: resting the pointer on it, clicking, Enter or the right arrow open it, the left arrow
 * and Escape go back one level. Render `openSubmenu()` the same way as the root, next to the item it came from. The focus and the
 * keyboard handler stay on the root menu, which follows the highlight through every level.
 * @example
 * const menu = new Menu({ items: ['copy', 'paste'], onAction: (key) => run(key) })
 * <button {...menu.parts.trigger()} onKeyDown={menu.keydown} onClick={menu.toggle} />
 * <ul {...menu.parts.menu()} onKeyDown={menu.keydown}>{keys.map((key) => <li {...menu.parts.item(key)} onPointerEnter={() => menu.hover(key)} onClick={() => menu.activate(key)} />)}</ul>
 * @example
 * const menu = new Menu({ items: [{ id: 'new', label: 'New', items: [{ id: 'file', label: 'File' }] }], children: (item) => item.items })
 */
class Menu<T, K = TDefaultKey<T>> extends ListControl<T, K, boolean> {
	/** Id of the menu element. */
	readonly menuId: string;
	/** Closes after an item is activated. */
	readonly closeOnAction: boolean;
	/** Stack used to decide which overlay is on top. */
	readonly layers: LayerStack;
	/** `open` or `closed`. */
	readonly state: Computed<'open' | 'closed'>;
	/** True while this is the most recently opened overlay; only then do Escape and clicks outside close it. Submenus count as part of the root. */
	readonly isTop: Computed<boolean>;
	/** The key of the last activated item, at any level. */
	readonly lastAction: Signal<K | undefined>;
	/** The menu this one is a submenu of. */
	readonly parent: Menu<T, K> | undefined;
	/** Key of the parent's item that opens this submenu. */
	readonly parentKey: K | undefined;
	/** The submenu that is open, to render beside its item (`parentKey`). */
	readonly openSubmenu: Computed<Menu<T, K> | undefined>;
	readonly #options: TMenuOptions<T, K>;
	readonly #submenus = new Map<K, Menu<T, K>>();
	readonly #openKey = signal<K | undefined>(undefined);
	readonly #hasSubmenus = computed(() => new Set(this.collection.entries().filter((entry) => this.#options.children?.(entry.item) !== undefined).map((entry) => entry.key)));
	#timer: ReturnType<typeof setTimeout> | undefined;

	/** Opens with `'first'` (default) or `'last'` item highlighted. */
	readonly show = (highlight: 'first' | 'last' = 'first'): boolean =>
		this.act(() => {
			this.set(true);
			if (highlight === 'last') this.navigation.last();
			else this.navigation.first();
		});

	/** Closes, with every submenu, and drops the highlight. */
	readonly hide = (): void => {
		this.closeSubmenu();
		this.set(false);
		this.navigation.clear();
	};

	/** Opens when closed, closes when open. */
	readonly toggle = (): boolean => (Signal.untracked(this.value) ? (this.hide(), true) : this.show());

	/**
	 * Runs an item: records it in `lastAction`, calls `onAction` and closes the whole menu (unless `closeOnAction` is false). An item with a
	 * submenu opens it instead. Ignores disabled items.
	 */
	readonly activate = (key: K): boolean => {
		const entry = Signal.untracked(() => this.collection.get(key));
		if (entry === undefined || entry.disabled) return false;
		if (Signal.untracked(() => this.hasSubmenu(key))) return this.showSubmenu(key);
		return this.act(() => {
			const root = this.root;
			this.lastAction.set(key);
			root.lastAction.set(key);
			this.#options.onAction?.(key, entry.item);
			if (this.closeOnAction) root.hide();
		});
	};

	/** Highlights the item under the pointer and, after `submenuDelay`, opens its submenu or closes the one of another item. */
	override readonly hover = (key: K): boolean =>
		this.act(() => {
			if (!this.navigation.setActive(key)) return;
			if (this.parent !== undefined) this.parent.#keepOpen(this);
			this.#cancelTimer();
			Signal.untracked(this.openSubmenu)?.navigation.clear();
			if (Signal.untracked(this.#openKey) === key) return;
			const opens = Signal.untracked(() => this.hasSubmenu(key));
			if (!opens && Signal.untracked(this.#openKey) === undefined) return;
			this.#timer = setTimeout(() => (opens ? this.showSubmenu(key, 'none') : this.closeSubmenu()), this.#options.submenuDelay ?? SUBMENU_DELAY_MILLISECONDS);
		});

	/** Call on a pointer down outside the trigger and every open menu (`openMenuIds`). Only closes when this menu is on top. */
	readonly interactOutside = (): boolean => {
		if (!Signal.untracked(this.isTop)) return false;
		this.root.hide();
		return true;
	};

	/**
	 * Attributes for each part of the control, to spread on the elements you render (see the class description for the anatomy).
	 */
	readonly parts = {
		trigger: (): TAttributes => ({
			id: this.id,
			'aria-haspopup': 'menu',
			'aria-expanded': HeadlessUtils.boolean(this.value()),
			'aria-controls': this.menuId,
			'aria-disabled': HeadlessUtils.ariaFlag(this.disabled()),
			'data-state': this.state(),
		}),
		menu: (): TAttributes => {
			this.layers.enter(this.id);
			return {
				id: this.menuId,
				role: 'menu',
				tabindex: -1,
				'aria-labelledby': this.parent === undefined ? this.id : this.parent.itemId(this.parentKey),
				'aria-orientation': this.orientation === 'horizontal' ? 'horizontal' : 'vertical',
				'aria-activedescendant': this.#activeItemId(),
				'aria-owns': this.openSubmenu()?.menuId,
				hidden: HeadlessUtils.presence(!this.value()),
				'data-state': this.state(),
			};
		},
		item: (key: K): TAttributes => {
			const entry = this.collection.get(key);
			const submenu = this.hasSubmenu(key);
			const expanded = submenu && this.#openKey() === key;
			const checked = entry === undefined ? undefined : this.#options.checked?.(entry.item);
			return {
				id: this.itemId(key),
				role: checked === undefined ? 'menuitem' : 'menuitemcheckbox',
				tabindex: -1,
				'aria-haspopup': submenu ? 'menu' : undefined,
				'aria-expanded': submenu ? HeadlessUtils.boolean(expanded) : undefined,
				'aria-checked': checked === undefined ? undefined : HeadlessUtils.boolean(checked),
				'aria-disabled': HeadlessUtils.ariaFlag(entry?.disabled ?? true),
				'data-highlighted': HeadlessUtils.presence(this.navigation.active() === key || expanded),
				'data-disabled': HeadlessUtils.presence(entry?.disabled ?? true),
			};
		},
	};

	constructor(options: TMenuOptions<T, K>);
	/** @internal */
	constructor(options: TMenuOptions<T, K>, parent: Menu<T, K>, parentKey: K);
	constructor(options: TMenuOptions<T, K>, parent?: Menu<T, K>, parentKey?: K) {
		super('menu', options, false, { orientation: 'vertical', typeahead: true });
		this.#options = options;
		this.parent = parent;
		this.parentKey = parentKey;
		this.menuId = `${this.id}-menu`;
		this.closeOnAction = options.closeOnAction ?? true;
		this.layers = options.layers ?? LayerStack.shared;
		this.lastAction = signal<K | undefined>(undefined);
		this.state = computed(() => (this.value() ? 'open' : 'closed'));
		this.openSubmenu = computed(() => {
			const key = this.#openKey();
			return key === undefined || !this.value() || !this.hasSubmenu(key) ? undefined : this.#submenuOf(key);
		});
		this.isTop = computed(() => this.value() && this.layers.isTop(this.root.id));
		if (parent === undefined) this.onDispose(this.layers.track(this.id, this.value));
		this.onDispose(() => {
			this.#cancelTimer();
			this.#submenus.forEach((submenu) => submenu.dispose());
		});
	}

	/** The outermost menu; itself when it is not a submenu. */
	get root(): Menu<T, K> {
		return this.parent === undefined ? this : this.parent.root;
	}

	/** Whether an item opens a submenu. Reactive. */
	hasSubmenu(key: K): boolean {
		return this.#hasSubmenus().has(key);
	}

	/** Opens the submenu of an item, highlighting its first item (or none, as the pointer does). Returns whether the item has one. */
	showSubmenu(key: K, highlight: 'first' | 'none' = 'first'): boolean {
		if (!Signal.untracked(() => this.hasSubmenu(key) && this.collection.isSelectable(key))) return false;
		return this.act(() => {
			this.#cancelTimer();
			if (Signal.untracked(this.#openKey) !== key) this.closeSubmenu();
			const submenu = this.#submenuOf(key);
			this.navigation.setActive(key);
			this.#openKey.set(key);
			submenu.show();
			if (highlight === 'none') submenu.navigation.clear();
		});
	}

	/** Closes the open submenu, keeping this menu open. */
	closeSubmenu(): void {
		this.#cancelTimer();
		const key = Signal.untracked(this.#openKey);
		if (key === undefined) return;
		this.#submenus.get(key)?.hide();
		this.#openKey.set(undefined);
	}

	/** Ids of this menu's element and of every submenu open from it: what counts as inside for a pointer down. */
	openMenuIds(): readonly string[] {
		return [this.menuId, ...(this.openSubmenu()?.openMenuIds() ?? [])];
	}

	protected override handleKey(event: TKeyIntent): boolean {
		if (!Signal.untracked(this.value)) {
			if (event.key === KEYS.ARROW_UP) return this.show('last');
			if (event.key === KEYS.ARROW_DOWN || event.key === KEYS.ENTER || event.key === KEYS.SPACE) return this.show('first');
			return false;
		}
		const submenu = Signal.untracked(this.openSubmenu);
		if (submenu !== undefined && Signal.untracked(submenu.navigation.active) !== undefined && event.key !== KEYS.TAB) return submenu.handleKey(event);
		const active = Signal.untracked(this.navigation.active);
		const [forward, back] = this.#options.direction === 'rtl' ? [KEYS.ARROW_LEFT, KEYS.ARROW_RIGHT] : [KEYS.ARROW_RIGHT, KEYS.ARROW_LEFT];
		switch (event.key) {
			case KEYS.ESCAPE:
				if (!Signal.untracked(this.isTop)) return false;
				if (submenu !== undefined) this.closeSubmenu();
				else this.#leave();
				return true;
			case KEYS.TAB:
				this.root.hide();
				return false;
			case KEYS.ENTER:
			case KEYS.SPACE:
				if (active !== undefined) this.activate(active);
				return true;
		}
		if (this.orientation === 'vertical') {
			if (event.key === forward && active !== undefined && this.showSubmenu(active)) return true;
			if (event.key === back && this.parent !== undefined) {
				this.#leave();
				return true;
			}
		}
		const moved = this.navigate(event);
		if (Signal.untracked(this.navigation.active) !== Signal.untracked(this.#openKey)) this.closeSubmenu();
		return moved;
	}

	#leave(): void {
		if (this.parent === undefined) this.hide();
		else this.parent.closeSubmenu();
	}

	#keepOpen(submenu: Menu<T, K>): void {
		this.#cancelTimer();
		if (submenu.parentKey !== undefined) this.navigation.setActive(submenu.parentKey);
		if (this.parent !== undefined) this.parent.#keepOpen(this);
	}

	#cancelTimer(): void {
		clearTimeout(this.#timer);
		this.#timer = undefined;
	}

	#activeItemId(): string | undefined {
		const submenu = this.openSubmenu();
		return (submenu === undefined ? undefined : submenu.#activeItemId()) ?? this.itemId(this.navigation.active());
	}

	#submenuOf(key: K): Menu<T, K> {
		const known = this.#submenus.get(key);
		if (known !== undefined) return known;
		const items = computed((): readonly T[] => {
			const entry = this.collection.get(key);
			const children = entry === undefined ? undefined : this.#options.children?.(entry.item);
			return (HeadlessUtils.isReactive<readonly T[]>(children) ? children() : (children as readonly T[] | undefined)) ?? [];
		});
		const submenu = new Menu<T, K>({ ...this.#options, items, id: HeadlessUtils.id('submenu'), value: undefined, reducer: undefined, layers: this.layers }, this, key);
		this.#submenus.set(key, submenu);
		return submenu;
	}
}

export { Menu };
