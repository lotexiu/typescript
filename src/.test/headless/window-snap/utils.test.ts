import { describe, expect, it } from 'vitest';
import { WindowSnapUtils } from '@ts/headless/window-snap/utils';
import type { TSnapZone } from '@ts/headless/window-snap/types';

const area = { x: 40, y: 10, width: 1001, height: 601 };
const quarters: readonly TSnapZone[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

describe('WindowSnapUtils', () => {
	it('covers the whole area with no gap or overlap, even with odd sizes', () => {
		const left = WindowSnapUtils.rect('left', area);
		const right = WindowSnapUtils.rect('right', area);
		expect(left.x + left.width).toBe(right.x);
		expect(right.x + right.width).toBe(area.x + area.width);
		const covered = quarters.map((zone) => WindowSnapUtils.rect(zone, area)).reduce((sum, rect) => sum + rect.width * rect.height, 0);
		expect(covered).toBe(area.width * area.height);
		expect(WindowSnapUtils.rect('maximized', area)).toEqual(area);
	});

	it.each([
		[{ x: 40, y: 300 }, 'left'],
		[{ x: 1041, y: 300 }, 'right'],
		[{ x: -30, y: 12 }, 'top-left'],
		[{ x: 1041, y: 600 }, 'bottom-right'],
		[{ x: 500, y: 10 }, 'maximized'],
		[{ x: 500, y: 611 }, undefined],
		[{ x: 500, y: 300 }, undefined],
	])('dropping at %o gives %s', (pointer, expected) => {
		expect(WindowSnapUtils.placementAt(pointer, area)).toBe(expected);
	});

	it('steps with the arrows and ignores other keys', () => {
		expect(WindowSnapUtils.step(undefined, 'ArrowLeft')).toBe('left');
		expect(WindowSnapUtils.step('left', 'ArrowRight')).toBe('restored');
		expect(WindowSnapUtils.step('left', 'ArrowLeft')).toBeUndefined();
		expect(WindowSnapUtils.step(undefined, 'a')).toBeUndefined();
	});
});
