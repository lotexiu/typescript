import { TControlOptions } from '../control/types';
import { TRange } from '../slider/types';

/** When the mouse wheel changes a `NumberField`: only while it has focus (so scrolling the page never edits it), always, or never. */
type TNumberFieldWheel = 'focused' | 'always' | 'never';

/** Options of a `NumberField`. Without `min` and `max` the value is unbounded; without `step` any value is kept and keys move by 1. */
type TNumberFieldOptions = TControlOptions<number> &
	Partial<TRange> & {
		/** Distance for PageUp/PageDown and Shift with arrows or wheel. Default `step * 10`. */
		readonly largeStep?: number;
		/** The text shown for a value. Default `String`. */
		readonly format?: (value: number) => string;
		/** Reads what the user typed, or `undefined` when it is not a number. Default `NumberFieldUtils.parse` (accepts `,` or `.` as decimal separator). */
		readonly parse?: (text: string) => number | undefined;
		/** The next value for one step up (`direction` 1) or down (-1), `large` for PageUp/PageDown and Shift. Default: adds `step` or `largeStep`; pass one for steps that are not linear, like semitones on a frequency. */
		readonly stepper?: (value: number, direction: 1 | -1, large: boolean) => number;
		/** When the wheel steps the value. Default `focused`. */
		readonly wheel?: TNumberFieldWheel;
	};

/** The part of a wheel event a `NumberField` reads. */
type TWheelIntent = {
	/** Vertical scroll amount; negative scrolls up and increases the value. */
	readonly deltaY: number;
	/** Horizontal scroll amount. Browsers turn Shift with a vertical wheel into a horizontal scroll, so it counts when `deltaY` is 0. */
	readonly deltaX?: number;
	/** Shift was held: moves by `largeStep`. */
	readonly shiftKey?: boolean;
	/** Called when the wheel was used, so the page does not scroll. */
	readonly preventDefault?: () => void;
};

export type { TNumberFieldWheel, TNumberFieldOptions, TWheelIntent };
