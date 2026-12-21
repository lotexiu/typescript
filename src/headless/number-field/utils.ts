import { STEP_PRECISION_DIGITS } from '../slider/declarations';
import { TRange } from '../slider/types';
import { TYPED_NUMBER_PATTERN } from './declarations';
import { TWheelIntent } from './types';

/**
 * Pure helpers of a `NumberField`: reading typed text and fitting a value into bounds that may be open (`-Infinity`/`Infinity`).
 */
class NumberFieldUtils {
	/**
	 * Reads a number typed by a person: ignores spaces, takes `,` or `.` as the decimal separator (when both appear, the last one is the
	 * decimal and the other groups thousands), the `−` sign and an exponent (`1e3`), like the native number input. Returns `undefined` for
	 * empty or invalid text, including the radix prefixes JavaScript would read (`0x10`, `0b1`, `0o7`) and `Infinity`.
	 */
	static parse(text: string): number | undefined {
		let cleaned = Array.from(text)
			.filter((character) => character.trim() !== '')
			.join('')
			.split('\u2212')
			.join('-');
		if (cleaned === '') return undefined;
		const lastComma = cleaned.lastIndexOf(',');
		const lastDot = cleaned.lastIndexOf('.');
		if (lastComma !== -1 && lastDot !== -1) {
			const grouping = lastComma > lastDot ? '.' : ',';
			cleaned = cleaned.split(grouping).join('');
		}
		const decimal = cleaned.replace(',', '.');
		if (!TYPED_NUMBER_PATTERN.test(decimal)) return undefined;
		const number = Number(decimal);
		return Number.isFinite(number) ? number : undefined;
	}

	/** The scroll amount of a wheel event: `deltaY`, or `deltaX` when `deltaY` is 0 (what browsers send for Shift with a vertical wheel). Negative means up. */
	static wheelDelta(event: TWheelIntent): number {
		return event.deltaY !== 0 ? event.deltaY : (event.deltaX ?? 0);
	}

	/** Clamps to the bounds and snaps to the step (counted from `min`, or from 0 when `min` is open), without floating point drift. */
	static normalize(value: number, range: TRange): number {
		const clamped = Math.min(range.max, Math.max(range.min, value));
		if (range.step === undefined || range.step <= 0) return clamped;
		const origin = Number.isFinite(range.min) ? range.min : 0;
		const snapped = Number(
			(origin + Math.round((clamped - origin) / range.step) * range.step).toPrecision(
				STEP_PRECISION_DIGITS
			)
		);
		return Math.min(range.max, Math.max(range.min, snapped));
	}
}

export { NumberFieldUtils };
