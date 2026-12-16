import { describe, it, expect } from 'vitest';
import { ResultUtils } from '@ts/result/utils';
import { PlainDate } from '@ts/plain/date/model';
import { PlainTime } from '@ts/plain/time/model';
import { CalendarUtils } from '@ts/calendar/utils';
import { TonalPalette } from '@ts/theme/palette/model';
import { ColorUtils } from '@ts/theme/color/utils';

describe('erros que eram silenciosos ou inesperados', () => {
	it('attempt devolve erro mesmo quando o lançado não vira texto', () => {
		expect(ResultUtils.attempt(() => {
			throw Object.create(null);
		}).ok).toBe(false);
	});

	it('NaN em data, hora e tom lança, e a transparência fica entre 0 e 1', () => {
		expect(() => PlainDate.from('2026-01-01').add({ days: Number.NaN })).toThrow(RangeError);
		expect(() => PlainTime.fromMilliseconds(Number.NaN)).toThrow(RangeError);
		const palette = new TonalPalette('#336699', 'primary');
		expect(() => palette.get(Number.NaN)).toThrow(RangeError);
		expect(ColorUtils.toHex(palette.get(50), -1)).toBe('#3690');
	});

	it('calendário normaliza início de semana e quantidade de semanas', () => {
		expect(CalendarUtils.weekdays(0 as never)).toEqual([7, 1, 2, 3, 4, 5, 6]);
		expect(CalendarUtils.month(2026, 1, { weeks: 2.5 as never })).toHaveLength(14);
	});
});
