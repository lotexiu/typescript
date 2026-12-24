import { LayerStack } from '../layer/model';
import { TListControlOptions } from '../list-control/types';
import { TMaybeReactive, TTextDirection } from '../types';

/** Options of a `Menu`. The value is whether the menu is open. */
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
};

export type { TMenuOptions };
