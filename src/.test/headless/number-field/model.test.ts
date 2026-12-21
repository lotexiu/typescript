import { describe, expect, it, vi } from 'vitest';
import { NumberField } from '@ts/headless/number-field/model';
import { NumberFieldUtils } from '@ts/headless/number-field/utils';
import { signal } from '@tsr-node/signal/model';

describe('NumberFieldUtils.parse', () => {
	it('reads comma or dot decimals, thousands groups, spaces and the unicode minus', () => {
		expect(NumberFieldUtils.parse('1,5')).toBe(1.5);
		expect(NumberFieldUtils.parse(' -2.25 ')).toBe(-2.25);
		expect(NumberFieldUtils.parse('1.234,5')).toBe(1234.5);
		expect(NumberFieldUtils.parse('1,234.5')).toBe(1234.5);
		expect(NumberFieldUtils.parse('\u22123')).toBe(-3);
		expect(NumberFieldUtils.parse('')).toBeUndefined();
		expect(NumberFieldUtils.parse('abc')).toBeUndefined();
	});

	it('takes exponents like the native number input, but not the radix prefixes of JavaScript', () => {
		expect(NumberFieldUtils.parse('1e3')).toBe(1000);
		expect(NumberFieldUtils.parse('2,5E-1')).toBe(0.25);
		expect(NumberFieldUtils.parse('+7')).toBe(7);
		expect(NumberFieldUtils.parse('0x10')).toBeUndefined();
		expect(NumberFieldUtils.parse('0b101')).toBeUndefined();
		expect(NumberFieldUtils.parse('0o17')).toBeUndefined();
		expect(NumberFieldUtils.parse('Infinity')).toBeUndefined();
		expect(NumberFieldUtils.parse('1.2.3')).toBeUndefined();
		expect(NumberFieldUtils.parse('-')).toBeUndefined();
	});

	it('normalizes into open or closed bounds and snaps to the step', () => {
		expect(
			NumberFieldUtils.normalize(0.30000000000000004, { min: -Infinity, max: Infinity, step: 0.1 })
		).toBe(0.3);
		expect(NumberFieldUtils.normalize(7.3, { min: -Infinity, max: 5, step: 0.5 })).toBe(5);
		expect(NumberFieldUtils.normalize(1.26, { min: 1, max: 2, step: 0.25 })).toBe(1.25);
		expect(NumberFieldUtils.normalize(3.14159, { min: -Infinity, max: Infinity })).toBe(3.14159);
	});
});

describe('NumberField', () => {
	it('keeps a draft while typing and writes it on commit', () => {
		const gain = new NumberField({ min: -24, max: 24, step: 0.5, value: 0 });
		gain.input('3,7');
		expect(gain.text()).toBe('3,7');
		expect(gain.value()).toBe(0);
		expect(gain.commit()).toBe(true);
		expect(gain.value()).toBe(3.5);
		expect(gain.text()).toBe('3.5');
		expect(gain.editing()).toBe(false);
	});

	it('keeps the value when the draft is not a number and flags it as invalid while editing', () => {
		const gain = new NumberField({ value: 2 });
		gain.input('dois');
		expect(gain.invalid()).toBe(true);
		gain.blur();
		expect(gain.value()).toBe(2);
		expect(gain.invalid()).toBe(false);
		expect(gain.text()).toBe('2');
	});

	it('follows the keyboard table and lets Escape drop the draft', () => {
		const field = new NumberField({ min: 0, max: 100, step: 1, value: 50 });
		field.keydown({ key: 'ArrowUp' });
		expect(field.value()).toBe(51);
		field.keydown({ key: 'ArrowDown', shiftKey: true });
		expect(field.value()).toBe(41);
		field.keydown({ key: 'PageUp' });
		expect(field.value()).toBe(51);
		field.keydown({ key: 'End' });
		expect(field.value()).toBe(100);
		field.keydown({ key: 'Home' });
		expect(field.value()).toBe(0);
		field.input('80');
		field.keydown({ key: 'Escape' });
		expect(field.text()).toBe('0');
		field.input('12');
		field.keydown({ key: 'Enter' });
		expect(field.value()).toBe(12);
		expect(field.keydown({ key: 'Escape' })).toBe(false);
	});

	it('leaves Enter alone when nothing was typed, so the surrounding form can submit', () => {
		const field = new NumberField({ value: 5 });
		let prevented = 0;
		const enter = { key: 'Enter', preventDefault: () => prevented++ };
		expect(field.keydown(enter)).toBe(false);
		expect(prevented).toBe(0);
		field.input('8');
		expect(field.keydown(enter)).toBe(true);
		expect(prevented).toBe(1);
		expect(field.value()).toBe(8);
		expect(field.keydown(enter)).toBe(false);
	});

	it('commits the draft before stepping', () => {
		const field = new NumberField({ step: 1, value: 0 });
		field.input('10');
		field.increment();
		expect(field.value()).toBe(11);
	});

	it('lets a stepper replace the linear step, like semitones on a frequency', () => {
		const frequency = new NumberField({
			min: 20,
			max: 20000,
			step: 0.1,
			value: 440,
			stepper: (value, direction, large) => value * 2 ** (direction * (large ? 1 : 1 / 12)),
		});
		frequency.keydown({ key: 'ArrowUp', shiftKey: true });
		expect(frequency.value()).toBe(880);
		frequency.keydown({ key: 'ArrowDown' });
		expect(frequency.value()).toBe(830.6);
		frequency.focus();
		frequency.wheel({ deltaY: 120, shiftKey: true });
		expect(frequency.value()).toBe(415.3);
	});

	it('uses the wheel only while focused by default', () => {
		const field = new NumberField({ step: 0.5, value: 1 });
		const preventDefault = vi.fn();
		expect(field.wheel({ deltaY: -100, preventDefault })).toBe(false);
		expect(preventDefault).not.toHaveBeenCalled();
		field.focus();
		expect(field.wheel({ deltaY: -100, preventDefault })).toBe(true);
		expect(field.value()).toBe(1.5);
		expect(preventDefault).toHaveBeenCalledTimes(1);
		field.wheel({ deltaY: 100, shiftKey: true });
		expect(field.value()).toBe(-3.5);
		field.wheel({ deltaY: 0, deltaX: -100, shiftKey: true });
		expect(field.value()).toBe(1.5);
	});

	it('honours the other wheel modes, disabled and open bounds in the attributes', () => {
		const always = new NumberField({ wheel: 'always', value: 0 });
		expect(always.wheel({ deltaY: -1 })).toBe(true);
		const never = new NumberField({ wheel: 'never', value: 0 });
		never.focus();
		expect(never.wheel({ deltaY: -1 })).toBe(false);
		const disabled = new NumberField({ disabled: true, value: 0 });
		disabled.focus();
		expect(disabled.wheel({ deltaY: -1 })).toBe(false);
		disabled.input('9');
		expect(disabled.editing()).toBe(false);
		const input = always.parts.input();
		expect(input.role).toBe('spinbutton');
		expect(input['aria-valuemin']).toBeUndefined();
		expect(input['aria-valuenow']).toBe(1);
	});

	it('writes through an external signal', () => {
		const stored = signal(4);
		const field = new NumberField({ value: stored, min: 0, max: 10 });
		field.increment();
		expect(stored()).toBe(5);
		stored.set(9);
		expect(field.text()).toBe('9');
	});
});
