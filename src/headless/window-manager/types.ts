import { TRect, TSize } from '../position/types';
import { TMaybeReactive } from '../types';
import { WindowFrame } from '../window-frame/model';

/** A window the manager knows: its id, its geometry and whatever the app attaches (title, icon, content). */
type TManagedWindow<Data = unknown> = {
	/** Unique id. */
	readonly id: string;
	/** Geometry and state. */
	readonly frame: WindowFrame;
	/** What the app attached when opening it. */
	readonly data: Data;
};

/** Options of a `WindowManager`. */
type TWindowManagerOptions = {
	/** Area windows open inside and are kept in (usually the viewport minus the taskbar). Static or reactive. */
	readonly bounds?: TMaybeReactive<TRect | undefined>;
	/** Distance between the corners of windows opened one after the other. Default `32`. */
	readonly cascadeStep?: number;
};

/** What to open: the geometry (`size` positions it in cascade) and the app's data. */
type TOpenWindowOptions<Data = unknown> = {
	/** Rectangle to open at; without it the window opens in cascade with `size`. */
	readonly rect?: TRect;
	/** Size when there is no `rect`. Default `480` by `320`. */
	readonly size?: TSize;
	/** Smallest size of the window. */
	readonly minimum?: TSize;
	/** Whether it can be resized. Default `true`. */
	readonly resizable?: boolean;
	/** Whether dragging it to an edge of the bounds snaps it. Default `false`. */
	readonly snap?: boolean;
	/** Whether dragging it by the title bar while maximized restores it. Default: the value of `snap`. */
	readonly dragToRestore?: boolean;
	/** Attached to the managed window. */
	readonly data: Data;
};

export type { TManagedWindow, TWindowManagerOptions, TOpenWindowOptions };
