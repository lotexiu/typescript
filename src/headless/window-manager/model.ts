import { Computed, computed } from '@tsr-node/computed/model';
import { Signal, signal } from '@tsr-node/signal/model';
import { TReactive } from '@tsr-node/types';
import { TRect } from '../position/types';
import { HeadlessUtils } from '../utils';
import { WindowFrame } from '../window-frame/model';
import { DEFAULT_WINDOW_SIZE, WINDOW_MANAGER_DEFAULTS } from './declarations';
import { TManagedWindow, TOpenWindowOptions, TWindowManagerOptions } from './types';

/**
 * The set of windows on a desktop: which are open, which is in front, which one has the focus and where a new one appears.
 * Each window is a `WindowFrame`; the manager keeps them in stacking order (last is on top) and drives focus, minimizing and closing,
 * as a taskbar needs.
 * @example
 * const desk = new WindowManager<{ title: string }>({ bounds: viewport })
 * desk.open('notes', { size: { width: 420, height: 300 }, data: { title: 'Notes' } })
 * desk.windows().map((managed) => desk.layerOf(managed.id))
 */
class WindowManager<Data = unknown> {
	/** Area windows open inside and are kept in. */
	readonly bounds: TReactive<TRect | undefined>;
	/** Open windows from the back to the front. */
	readonly windows: Signal<readonly TManagedWindow<Data>[]>;
	/** The window in front that is not minimized; it has the focus. */
	readonly active: Computed<TManagedWindow<Data> | undefined>;
	/** The windows that are not minimized, from the back to the front. */
	readonly visible: Computed<readonly TManagedWindow<Data>[]>;
	readonly #cascadeStep: number;
	#opened = 0;

	/** Opens a window (or brings the open one with that id to the front) and focuses it. */
	readonly open = (id: string, options: TOpenWindowOptions<Data>): TManagedWindow<Data> => {
		const existing = this.get(id);
		if (existing !== undefined) {
			this.focus(id);
			return existing;
		}
		const size = options.size ?? DEFAULT_WINDOW_SIZE;
		const frame = new WindowFrame({
			id: `${HeadlessUtils.id('window')}-${id}`,
			value: options.rect ?? { ...this.#cascade(size.width, size.height), ...size },
			bounds: this.bounds,
			minimum: options.minimum,
			resizable: options.resizable,
			snap: options.snap,
			dragToRestore: options.dragToRestore,
		});
		const managed = { id, frame, data: options.data };
		this.windows.set([...Signal.untracked(this.windows), managed]);
		this.#opened += 1;
		return managed;
	};

	/** Closes a window and releases its frame. */
	readonly close = (id: string): boolean => {
		const managed = this.get(id);
		if (managed === undefined) return false;
		this.windows.set(Signal.untracked(this.windows).filter((candidate) => candidate !== managed));
		managed.frame.dispose();
		return true;
	};

	/** Brings a window to the front, restoring it when minimized. */
	readonly focus = (id: string): boolean => {
		const managed = this.get(id);
		if (managed === undefined) return false;
		if (managed.frame.state() === 'minimized') managed.frame.restore();
		const others = Signal.untracked(this.windows).filter((candidate) => candidate !== managed);
		this.windows.set([...others, managed]);
		return true;
	};

	/** What a taskbar button does: minimizes the focused window, otherwise brings the window forward. */
	readonly toggle = (id: string): boolean => {
		const managed = this.get(id);
		if (managed === undefined) return false;
		if (Signal.untracked(this.active)?.id === id) return managed.frame.minimize();
		return this.focus(id);
	};

	/** Minimizes every window. */
	readonly minimizeAll = (): void => {
		for (const managed of Signal.untracked(this.windows)) managed.frame.minimize();
	};

	/** Closes every window. */
	readonly closeAll = (): void => {
		for (const managed of [...Signal.untracked(this.windows)]) this.close(managed.id);
	};

	constructor(options: TWindowManagerOptions = {}) {
		this.bounds = HeadlessUtils.reactive(options.bounds);
		this.#cascadeStep = options.cascadeStep ?? WINDOW_MANAGER_DEFAULTS.CASCADE_STEP;
		this.windows = signal<readonly TManagedWindow<Data>[]>([]);
		this.visible = computed(() => this.windows().filter((managed) => managed.frame.state() !== 'minimized'));
		this.active = computed(() => this.visible().at(-1));
	}

	/** The window with that id. */
	get(id: string): TManagedWindow<Data> | undefined {
		return Signal.untracked(this.windows).find((managed) => managed.id === id);
	}

	/** Stacking position of a window, from `0` at the back (use it as `z-index`). */
	layerOf(id: string): number {
		return this.windows().findIndex((managed) => managed.id === id);
	}

	#cascade(width: number, height: number): { x: number; y: number } {
		const bounds = Signal.untracked(this.bounds) ?? { x: 0, y: 0, width: Number.POSITIVE_INFINITY, height: Number.POSITIVE_INFINITY };
		const slot = this.#opened % WINDOW_MANAGER_DEFAULTS.CASCADE_LIMIT;
		const x = bounds.x + this.#cascadeStep + slot * this.#cascadeStep;
		const y = bounds.y + this.#cascadeStep + slot * this.#cascadeStep;
		return { x: Math.max(bounds.x, Math.min(x, bounds.x + bounds.width - width)), y: Math.max(bounds.y, Math.min(y, bounds.y + bounds.height - height)) };
	}
}

export { WindowManager };
