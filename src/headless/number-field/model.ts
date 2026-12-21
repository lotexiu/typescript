import { Computed, computed } from '@tsr-node/computed/model';
import { Signal, signal } from '@tsr-node/signal/model';
import { Control } from '../control/model';
import { KEYS } from '../declarations';
import { TRange } from '../slider/types';
import { TAttributes, TKeyIntent } from '../types';
import { HeadlessUtils } from '../utils';
import { NUMBER_FIELD_DEFAULTS } from './declarations';
import { TNumberFieldOptions, TNumberFieldWheel, TWheelIntent } from './types';
import { NumberFieldUtils } from './utils';

/**
 * A number typed in a text input, with bounds, step, arrows and the mouse wheel.
 *
 * While the person types, `input(text)` keeps a draft and `text` shows it; `commit()` (Enter or `blur`) reads the draft and writes the
 * value, and Escape goes back. Enter with nothing typed is left alone, so it still submits the surrounding form. Arrows step by `step` (Shift for `largeStep`), PageUp/PageDown by `largeStep`, Home/End go to the bounds; `stepper` replaces the step for scales that are not linear.
 * The wheel, wired to `wheel(event)`, steps only while the field has focus by default, so scrolling the page past it never edits it.
 *
 * Anatomy: `parts.input()` (`role="spinbutton"`).
 * @example
 * const gain = new NumberField({ min: -24, max: 24, step: 0.5, value: 0 })
 * <input {...gain.parts.input()} value={gain.text()} onInput={(event) => gain.input(event.target.value)} onKeyDown={gain.keydown} onFocus={gain.focus} onBlur={gain.blur} />
 * input.addEventListener('wheel', gain.wheel, { passive: false })
 */
class NumberField extends Control<number> {
	/** Bounds and step; open bounds are `-Infinity` and `Infinity`. */
	readonly range: TRange;
	/** Distance for PageUp/PageDown and Shift. */
	readonly largeStep: number;
	/** When the wheel steps the value. */
	readonly wheelMode: TNumberFieldWheel;
	/** The field has focus. */
	readonly focused: Signal<boolean>;
	/** The person typed something not yet committed. */
	readonly editing: Signal<boolean>;
	/** What the person is typing. */
	readonly draft: Signal<string>;
	/** The value through `format`. */
	readonly formatted: Computed<string>;
	/** The text to show in the input: the draft while editing, the formatted value otherwise. */
	readonly text: Computed<string>;
	/** The draft is not a number. */
	readonly invalid: Computed<boolean>;
	readonly #parse: (text: string) => number | undefined;
	readonly #stepper: (value: number, direction: 1 | -1, large: boolean) => number;

	/** Call when the input gains focus. */
	readonly focus = (): void => {
		this.focused.set(true);
	};

	/** Call when the input loses focus; commits the draft. */
	readonly blur = (): void => {
		Signal.batch(() => {
			this.commit();
			this.focused.set(false);
		});
	};

	/** Call on every change with the input's text. Keeps it as a draft until `commit`. */
	readonly input = (text: string): void => {
		if (!Signal.untracked(this.interactive)) return;
		Signal.batch(() => {
			this.draft.set(text);
			this.editing.set(true);
		});
	};

	/** Writes the draft as the value when it is a number, then shows the formatted value again. Returns whether the value changed. */
	readonly commit = (): boolean => {
		if (!Signal.untracked(this.editing)) return false;
		const typed = this.#parse(Signal.untracked(this.draft));
		let changed = false;
		Signal.batch(() => {
			if (typed !== undefined) changed = this.set(typed);
			this.editing.set(false);
		});
		return changed;
	};

	/** Drops the draft and shows the value again. */
	readonly revert = (): void => {
		this.editing.set(false);
	};

	/** One step up, or a large one (after committing the draft). */
	readonly increment = (large = false): boolean => this.act(() => this.#stepBy(1, large));
	/** One step down, or a large one (after committing the draft). */
	readonly decrement = (large = false): boolean => this.act(() => this.#stepBy(-1, large));

	/** Wheel handler: steps up when scrolling up, by `largeStep` with Shift. Respects `wheelMode`; calls `preventDefault` and returns `true` when it handled the event. */
	readonly wheel = (event: TWheelIntent): boolean => {
		const delta = NumberFieldUtils.wheelDelta(event);
		if (this.wheelMode === 'never' || delta === 0) return false;
		if (this.wheelMode === 'focused' && !Signal.untracked(this.focused)) return false;
		const handled = this.act(() => this.#stepBy(delta < 0 ? 1 : -1, event.shiftKey === true));
		if (handled) event.preventDefault?.();
		return handled;
	};

	/**
	 * Attributes for each part of the control, to spread on the elements you render (see the class description for the anatomy).
	 */
	readonly parts = {
		input: (): TAttributes => ({
			id: this.id,
			role: 'spinbutton',
			inputmode: 'decimal',
			autocomplete: 'off',
			'aria-valuenow': this.value(),
			'aria-valuemin': Number.isFinite(this.range.min) ? this.range.min : undefined,
			'aria-valuemax': Number.isFinite(this.range.max) ? this.range.max : undefined,
			'aria-valuetext': this.formatted(),
			'aria-invalid': HeadlessUtils.ariaFlag(this.invalid()),
			disabled: HeadlessUtils.presence(this.disabled()),
			readonly: HeadlessUtils.presence(this.readOnly()),
			'data-focused': HeadlessUtils.presence(this.focused()),
			'data-editing': HeadlessUtils.presence(this.editing()),
			'data-invalid': HeadlessUtils.presence(this.invalid()),
			'data-disabled': HeadlessUtils.presence(this.disabled()),
		}),
	};

	constructor(options: TNumberFieldOptions = {}) {
		const min = options.min ?? -Infinity;
		const range = { min, max: Math.max(min, options.max ?? Infinity), step: options.step };
		const value =
			typeof options.value === 'number' ?
				NumberFieldUtils.normalize(options.value, range)
			:	options.value;
		super('number-field', { ...options, value }, Number.isFinite(range.min) ? range.min : 0);
		this.range = range;
		this.largeStep = options.largeStep ?? this.#step * NUMBER_FIELD_DEFAULTS.STEPS_PER_LARGE_STEP;
		this.wheelMode = options.wheel ?? NUMBER_FIELD_DEFAULTS.WHEEL;
		this.#parse = options.parse ?? NumberFieldUtils.parse;
		this.#stepper =
			options.stepper ??
			((current, direction, large) => current + direction * (large ? this.largeStep : this.#step));
		const format = options.format ?? String;
		this.focused = signal(false);
		this.editing = signal(false);
		this.draft = signal('');
		this.formatted = computed(() => format(this.value()));
		this.text = computed(() => (this.editing() ? this.draft() : this.formatted()));
		this.invalid = computed(() => this.editing() && this.#parse(this.draft()) === undefined);
	}

	get #step(): number {
		const step = this.range.step ?? NUMBER_FIELD_DEFAULTS.KEY_STEP;
		return step > 0 ? step : NUMBER_FIELD_DEFAULTS.KEY_STEP;
	}

	#stepBy(direction: 1 | -1, large: boolean): void {
		this.commit();
		this.set(this.#stepper(Signal.untracked(this.value), direction, large));
	}

	protected override normalize(next: number, current: number): number {
		if (typeof next !== 'number' || Number.isNaN(next)) return current;
		return NumberFieldUtils.normalize(next, this.range);
	}

	protected override handleKey(event: TKeyIntent): boolean {
		const large = event.shiftKey === true;
		switch (event.key) {
			case KEYS.ARROW_UP:
				return this.increment(large);
			case KEYS.ARROW_DOWN:
				return this.decrement(large);
			case KEYS.PAGE_UP:
				return this.increment(true);
			case KEYS.PAGE_DOWN:
				return this.decrement(true);
			case KEYS.HOME:
				return Number.isFinite(this.range.min) && this.act(() => this.set(this.range.min));
			case KEYS.END:
				return Number.isFinite(this.range.max) && this.act(() => this.set(this.range.max));
			case KEYS.ENTER:
				if (!Signal.untracked(this.editing)) return false;
				return this.act(() => this.commit());
			case KEYS.ESCAPE:
				if (!Signal.untracked(this.editing)) return false;
				this.revert();
				return true;
			default:
				return false;
		}
	}
}

export { NumberField };
