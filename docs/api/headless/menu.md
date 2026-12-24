# `headless/menu`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`Menu`](#menu) | classe | A button that opens a list of actions (the APG "menu button"). `value` is whether the menu is open; activating an item calls `onAction` and records it in `lastAction`. |
| [`TMenuOptions`](#tmenuoptions) | tipo | Options of a `Menu`. The value is whether the menu is open. |

---

## `Menu`

classe · [src/headless/menu/model.ts:26](../../../src/headless/menu/model.ts#L26)

A button that opens a list of actions (the APG "menu button"). `value` is whether the menu is open; activating an
item calls `onAction` and records it in `lastAction`.

With `children`, an item opens a submenu instead: resting the pointer on it, clicking, Enter or the right arrow open it, the left arrow
and Escape go back one level. Render `openSubmenu()` the same way as the root, next to the item it came from. The focus and the
keyboard handler stay on the root menu, which follows the highlight through every level.

```ts
class Menu<T, K = TDefaultKey<T>> extends ListControl<T, K, boolean>
```

Estende [`ListControl`](list-control.md#listcontrol) — os membros herdados estão documentados lá.

**Exemplo**

```ts
const menu = new Menu({ items: ['copy', 'paste'], onAction: (key) => run(key) })
<button {...menu.parts.trigger()} onKeyDown={menu.keydown} onClick={menu.toggle} />
<ul {...menu.parts.menu()} onKeyDown={menu.keydown}>{keys.map((key) => <li {...menu.parts.item(key)} onPointerEnter={() => menu.hover(key)} onClick={() => menu.activate(key)} />)}</ul>
```

**Exemplo**

```ts
const menu = new Menu({ items: [{ id: 'new', label: 'New', items: [{ id: 'file', label: 'File' }] }], children: (item) => item.items })
```

### Construtor

#### `constructor(options: TMenuOptions<T, K>)`

#### `constructor(options: TMenuOptions<T, K>, parent?: Menu<T, K>, parentKey?: K)`

### Propriedades

#### `readonly menuId: string`

Id of the menu element.

#### `readonly closeOnAction: boolean`

Closes after an item is activated.

#### `readonly layers: LayerStack`

Stack used to decide which overlay is on top.

#### `readonly state: Computed<'open' | 'closed'>`

`open` or `closed`.

#### `readonly isTop: Computed<boolean>`

True while this is the most recently opened overlay; only then do Escape and clicks outside close it. Submenus count as part of the root.

#### `readonly lastAction: Signal<K | undefined>`

The key of the last activated item, at any level.

#### `readonly parent: Menu<T, K> | undefined`

The menu this one is a submenu of.

#### `readonly parentKey: K | undefined`

Key of the parent's item that opens this submenu.

#### `readonly openSubmenu: Computed<Menu<T, K> | undefined>`

The submenu that is open, to render beside its item (`parentKey`).

#### `get root(): Menu<T, K>`

The outermost menu; itself when it is not a submenu.

### Métodos

#### `show(highlight: 'first' | 'last' = 'first'): boolean`

Opens with `'first'` (default) or `'last'` item highlighted.

#### `hide(): void`

Closes, with every submenu, and drops the highlight.

#### `toggle(): boolean`

Opens when closed, closes when open.

#### `activate(key: K): boolean`

Runs an item: records it in `lastAction`, calls `onAction` and closes the whole menu (unless `closeOnAction` is false). An item with a
submenu opens it instead. Ignores disabled items.

#### `hover(key: K): boolean`

Highlights the item under the pointer and, after `submenuDelay`, opens its submenu or closes the one of another item.

#### `interactOutside(): boolean`

Call on a pointer down outside the trigger and every open menu (`openMenuIds`). Only closes when this menu is on top.

#### `parts.trigger(): TAttributes`

#### `parts.menu(): TAttributes`

#### `parts.item(key: K): TAttributes`

#### `hasSubmenu(key: K): boolean`

Whether an item opens a submenu. Reactive.

#### `showSubmenu(key: K, highlight: 'first' | 'none' = 'first'): boolean`

Opens the submenu of an item, highlighting its first item (or none, as the pointer does). Returns whether the item has one.

#### `closeSubmenu(): void`

Closes the open submenu, keeping this menu open.

#### `openMenuIds(): readonly string[]`

Ids of this menu's element and of every submenu open from it: what counts as inside for a pointer down.

---

## `TMenuOptions`

tipo · [src/headless/menu/types.ts:6](../../../src/headless/menu/types.ts#L6)

Options of a `Menu`. The value is whether the menu is open.

```ts
type TMenuOptions<T, K> = TListControlOptions<T, K, boolean> & {
	/** Called when an item is activated (click, Enter or Space), at any level. */
	readonly onAction?: (key: NoInfer<K>, item: NoInfer<T>) => void;
	/** The items of the submenu an item opens, or `undefined` for an item that runs an action. Submenus can have submenus. */
	readonly children?: (item: NoInfer<T>) => TMaybeReactive<readonly NoInfer<T>[]> | undefined;
	/** For an item that turns something on and off: whether it is on. Leave `undefined` for the others. Its `item` part becomes a `menuitemcheckbox` with `aria-checked`; read signals here and it stays up to date. */
	readonly checked?: (item: NoInfer<T>) => boolean | undefined;
	/** How long the pointer rests on an item before its submenu opens (or the open one closes), in milliseconds, so crossing other items on the way to a submenu does not close it. Default `160`. */
	readonly submenuDelay?: number;
	/** Reading direction: in `rtl` the left arrow opens a submenu and the right arrow goes back. Default `ltr`. */
	readonly direction?: TTextDirection;
	/** Close after an item is activated. Default `true`. */
	readonly closeOnAction?: boolean;
	/** Stack used to decide which overlay is on top. Default `LayerStack.shared`. */
	readonly layers?: LayerStack;
}
```
