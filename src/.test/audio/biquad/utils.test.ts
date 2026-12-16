import { describe, it, expect } from 'vitest';
import { BiquadUtils } from '@ts/audio/biquad/utils';
import { BIQUAD_TYPES } from '@ts/audio/biquad/declarations';
import type { TBiquadFilter } from '@ts/audio/biquad/types';

const sampleRate = 48000;
const gainAt = (filter: TBiquadFilter, frequency: number) => BiquadUtils.response([filter], [frequency], sampleRate)[0];

describe('BiquadUtils', () => {
	it('boosts and cuts a peak by exactly its gain at the center, and leaves far frequencies alone', () => {
		expect(gainAt({ type: 'peaking', frequency: 1000, gain: 6, quality: 1.4 }, 1000)).toBeCloseTo(6, 6);
		expect(gainAt({ type: 'peaking', frequency: 1000, gain: -9, quality: 1.4 }, 1000)).toBeCloseTo(-9, 6);
		expect(gainAt({ type: 'peaking', frequency: 1000, gain: 6, quality: 1.4 }, 20)).toBeCloseTo(0, 1);
	});

	it('raises one side of a shelf and keeps the other', () => {
		expect(gainAt({ type: 'lowshelf', frequency: 200, gain: 8 }, 1)).toBeCloseTo(8, 2);
		expect(gainAt({ type: 'lowshelf', frequency: 200, gain: 8 }, 20000)).toBeCloseTo(0, 2);
		expect(gainAt({ type: 'highshelf', frequency: 4000, gain: -8 }, 23000)).toBeCloseTo(-8, 1);
		expect(gainAt({ type: 'highshelf', frequency: 4000, gain: -8 }, 20)).toBeCloseTo(0, 2);
	});

	it('passes one side and rolls off the other', () => {
		expect(gainAt({ type: 'lowpass', frequency: 1000 }, 1000)).toBeCloseTo(-3.01, 1);
		expect(gainAt({ type: 'lowpass', frequency: 1000 }, 10)).toBeCloseTo(0, 3);
		expect(gainAt({ type: 'highpass', frequency: 1000 }, 100)).toBeLessThan(-39);
		expect(gainAt({ type: 'notch', frequency: 1000, quality: 2 }, 1000)).toBeLessThan(-100);
		expect(gainAt({ type: 'bandpass', frequency: 1000, quality: 2 }, 1000)).toBeCloseTo(0, 6);
		expect(gainAt({ type: 'allpass', frequency: 1000 }, 3000)).toBeCloseTo(0, 6);
	});

	it('adds the decibels of a chain', () => {
		const band: TBiquadFilter = { type: 'peaking', frequency: 500, gain: 3, quality: 1 };
		expect(BiquadUtils.response([band, band], [500], sampleRate)[0]).toBeCloseTo(6, 6);
		expect(BiquadUtils.response([], [500], sampleRate)).toEqual([0]);
	});

	it('normalizes every type and never returns a non finite gain', () => {
		for (const type of BIQUAD_TYPES) {
			const coefficients = BiquadUtils.coefficients({ type, frequency: 1000, gain: 4 }, sampleRate);
			expect(coefficients.feedback[0]).toBe(1);
			for (const frequency of [0, 20, 1000, 24000]) {
				expect(Number.isFinite(BiquadUtils.gainAt(coefficients, frequency, sampleRate))).toBe(true);
			}
		}
	});

	it('gives the node its quality in decibels only where it expects decibels', () => {
		expect(BiquadUtils.nodeQuality('lowpass', 1)).toBe(0);
		expect(BiquadUtils.nodeQuality('highpass', 10)).toBeCloseTo(20, 9);
		expect(BiquadUtils.nodeQuality('peaking', 2)).toBe(2);
	});
});
