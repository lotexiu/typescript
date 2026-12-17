import { describe, it, expect } from 'vitest';
import { AnalogBandUtils } from '@ts/audio/analog-equalizer/utils';
import {
	ANALOG_BAND_TYPES,
	ANALOG_BIQUAD_TYPES,
	ANALOG_GAIN_TYPES,
} from '@ts/audio/analog-equalizer/declarations';
import type { TAnalogBand } from '@ts/audio/analog-equalizer/types';

const band = (
	type: TAnalogBand['type'],
	frequency: number,
	gain = 0,
	quality = 1,
	slope = 1,
	width = 4
): TAnalogBand => ({ type, frequency, gain, quality, width, slope });
const logSpace = (count: number) =>
	Array.from({ length: count }, (_unused, index) => 20 * 1000 ** (index / (count - 1)));
const FREQUENCIES = [100, 500, 1000, 4000, 12000];

describe('AnalogBandUtils.response', () => {
	it('matches the levels of the reference studio for every family of types', () => {
		const reference: ReadonlyArray<readonly [TAnalogBand, readonly number[]]> = [
			[band('bell', 1000, 6, 1.4), [0.045383, 1.454792, 6.0, 0.300754, 0.031407]],
			[band('bell', 250, -9, 0.8, 2), [-3.521958, -4.985741, -1.534922, -0.102715, -0.01146]],
			[band('ladderpass', 1000, 9, 1.5), [-0.944969, 10.415907, 9.787864, 4.524977, -0.681324]],
			[
				band('ladderrejection', 800, 6, 0.4, 2, 3),
				[5.891617, 0.614473, 0.294114, 5.406801, 5.987992],
			],
			[band('lowshelf', 200, 8, 1.5), [9.175967, -0.839726, -0.223693, -0.014081, -0.001565]],
			[band('lowpass', 1000, 0, 0.4, 2), [-0.004413, -0.609599, -6.196078, -48.220706, -86.33738]],
			[band('resonance', 1000, 9, 3), [0.00859, 0.355116, 9.0, 0.059415, 0.005931]],
			[
				band('bandpass', 1000, 0, 0.4, 2, 2),
				[-27.973287, -3.125993, -0.609599, -12.349827, -31.134638],
			],
		];
		for (const [entry, levels] of reference) {
			const result = AnalogBandUtils.response([entry], FREQUENCIES);
			levels.forEach((level, index) => expect(result[index]).toBeCloseTo(level, 5));
		}
	});

	it('adds the decibels of a chain and ignores an empty one', () => {
		const first = band('bell', 500, 3, 1);
		expect(AnalogBandUtils.response([first, first], [500])[0]).toBeCloseTo(
			2 * AnalogBandUtils.response([first], [500])[0],
			9
		);
		expect(AnalogBandUtils.response([], [500])).toEqual([0]);
		expect(AnalogBandUtils.response([band('off', 500, 9)], [500])).toEqual([0]);
	});

	it('gives a bell exactly its gain at the center and a ladder a plateau between its edges', () => {
		expect(AnalogBandUtils.response([band('bell', 1000, -9, 1.4)], [1000])[0]).toBeCloseTo(-9, 6);
		const [below, inside, above] = AnalogBandUtils.response(
			[band('ladderpass', 1000, 8, 1, 1, 4)],
			[20, 1000, 20000]
		);
		expect(inside).toBeGreaterThan(7);
		expect(Math.abs(below)).toBeLessThan(0.5);
		expect(Math.abs(above)).toBeLessThan(0.5);
	});

	it('never returns a non finite level', () => {
		for (const type of ANALOG_BAND_TYPES)
			for (const slope of [1, 2, 3, 4]) {
				const levels = AnalogBandUtils.response([band(type, 1000, 9, 1.5, slope)], logSpace(40));
				expect(levels.every(Number.isFinite)).toBe(true);
			}
	});
});

describe('AnalogBandUtils.digitalSections', () => {
	it('makes one section per analog section, finite, and a flat chain for no bands', () => {
		expect(AnalogBandUtils.digitalSections([], 48000)).toEqual([]);
		expect(AnalogBandUtils.digitalSections([band('bell', 1000, 6, 1.4, 2)], 48000)).toHaveLength(2);
		expect(AnalogBandUtils.digitalSections([band('ladderpass', 1000, 6, 1)], 48000)).toHaveLength(
			2
		);
		for (const type of ANALOG_BAND_TYPES)
			for (const section of AnalogBandUtils.digitalSections([band(type, 1000, 6, 1.5, 3)], 44100)) {
				expect(section).toHaveLength(5);
				expect(section.every(Number.isFinite)).toBe(true);
			}
	});

	it('reproduces the analog level at the band frequency once the sections are run as digital biquads', () => {
		const sampleRate = 48000;
		const [section] = AnalogBandUtils.digitalSections([band('bell', 1000, 6, 1.4)], sampleRate);
		const angle = (2 * Math.PI * 1000) / sampleRate;
		const evaluate = (first: number, second: number, third: number) =>
			Math.hypot(
				first + second * Math.cos(angle) + third * Math.cos(2 * angle),
				second * Math.sin(angle) + third * Math.sin(2 * angle)
			);
		const level =
			20 *
			Math.log10(
				evaluate(section[0], section[1], section[2]) / evaluate(1, section[3], section[4])
			);
		expect(level).toBeCloseTo(6, 6);
	});
});

describe('AnalogBandUtils.toBiquad', () => {
	const sameCurve = (original: TAnalogBand) => {
		const conversion = AnalogBandUtils.toBiquad([original]);
		const before = AnalogBandUtils.response([original], logSpace(120));
		const after = AnalogBandUtils.response(conversion.bands, logSpace(120));
		return {
			conversion,
			worst: Math.max(...before.map((value, index) => Math.abs(value - after[index]))),
		};
	};

	it('rewrites a ladder-pass as two high shelves and a ladder-rejection as a low plus a high shelf, with the same curve', () => {
		const pass = sameCurve(band('ladderpass', 1000, 9, 1.5, 2, 4));
		expect(pass.conversion.bands.map((entry) => entry.type)).toEqual(['highshelf', 'highshelf']);
		expect(pass.conversion.bands[1].gain).toBe(-9);
		expect(pass.conversion.approximated).toBe(0);
		expect(pass.worst).toBeLessThan(1e-9);
		const rejection = sameCurve(band('ladderrejection', 800, 6, 0.4, 2, 3));
		expect(rejection.conversion.bands.map((entry) => entry.type)).toEqual([
			'lowshelf',
			'highshelf',
		]);
		expect(rejection.worst).toBeLessThan(1e-9);
	});

	it('rewrites a resonance as a bell with another Q, with the same curve', () => {
		for (const slope of [1, 2, 3]) {
			const result = sameCurve(band('resonance', 1000, 9, 3, slope));
			expect(result.conversion.bands.map((entry) => entry.type)).toEqual(['bell']);
			expect(result.worst).toBeLessThan(1e-9);
		}
	});

	it('keeps the types a biquad already has, and counts what has no exact twin', () => {
		for (const type of ANALOG_BIQUAD_TYPES) {
			const entry = band(type, 1000, 5, 1.2, 2);
			expect(AnalogBandUtils.toBiquad([entry])).toEqual({ bands: [entry], approximated: 0 });
		}
		expect(AnalogBandUtils.toBiquad([band('bandpass', 1000, 0, 0.4, 2, 2)]).approximated).toBe(1);
		expect(AnalogBandUtils.toBiquad([band('ladderpass', 18000, 6, 1, 1, 6)]).approximated).toBe(1);
	});

	it('copies the extra properties of the band to every replacement and respects the band limit', () => {
		const tagged = { ...band('ladderpass', 1000, 6), solo: true, mute: false };
		expect(AnalogBandUtils.toBiquad([tagged]).bands.every((entry) => entry.solo === true)).toBe(
			true
		);
		const many = Array.from({ length: 5 }, () => band('ladderpass', 1000, 6));
		const limited = AnalogBandUtils.toBiquad(many, 6);
		expect(limited.bands).toHaveLength(6);
		expect(limited.approximated).toBe(4);
	});
});

describe('AnalogBandUtils quality conversion', () => {
	it('converts the Q to the biquad convention and back for every type that has one', () => {
		for (const type of ANALOG_BIQUAD_TYPES) {
			if (!AnalogBandUtils.needsQualityConversion(type)) continue;
			for (const slope of [1, 2, 3])
				for (const quality of [0.2, 1, 4.5]) {
					const entry = band(type, 1000, ANALOG_GAIN_TYPES.includes(type) ? 8 : 0, quality, slope);
					const biquad = AnalogBandUtils.biquadQuality(entry);
					expect(AnalogBandUtils.analogQuality(type, biquad, entry.gain, slope)).toBeCloseTo(
						quality,
						9
					);
				}
		}
	});

	it('leaves the Q alone for types without a conversion and never goes below zero', () => {
		expect(AnalogBandUtils.needsQualityConversion('allpass')).toBe(false);
		expect(AnalogBandUtils.biquadQuality(band('ladderpass', 1000, 6, 2.5))).toBe(2.5);
		expect(AnalogBandUtils.analogQuality('lowpass', 0.1, 0, 1)).toBe(0);
	});
});
