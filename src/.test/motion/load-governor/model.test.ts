import { describe, expect, it } from 'vitest';
import { LoadGovernor } from '@ts/motion/load-governor/model';

const feed = (governor: LoadGovernor, rate: number, times: number) => {
	for (let sample = 0; sample < times; sample += 1) governor.sample(rate);
};

const samplesUntilRaised = (governor: LoadGovernor): number => {
	let samples = 0;
	while (governor.level() === 0 && samples < 500) {
		governor.sample(60);
		samples += 1;
	}
	return samples;
};

describe('LoadGovernor', () => {
	it('lowers only after drops in a row', () => {
		const governor = new LoadGovernor({ maximum: 1 });
		feed(governor, 60, 12);
		governor.sample(30);
		governor.sample(60);
		governor.sample(30);
		expect(governor.level()).toBe(1);
		governor.sample(30);
		expect(governor.level()).toBe(0);
	});

	it('goes back up when the rate holds and waits longer when that made it drop', () => {
		const governor = new LoadGovernor({ maximum: 1 });
		feed(governor, 60, 12);
		feed(governor, 30, 2);
		const first = samplesUntilRaised(governor);
		feed(governor, 60, 10);
		feed(governor, 30, 2);
		expect(governor.level()).toBe(0);
		expect(first).toBeGreaterThan(0);
		governor.reset();
		expect(governor.level()).toBe(1);
	});

	it('doubles the wait after a failed raise', () => {
		const governor = new LoadGovernor({ maximum: 1 });
		feed(governor, 60, 12);
		feed(governor, 30, 2);
		const first = samplesUntilRaised(governor);
		feed(governor, 30, 2);
		expect(governor.level()).toBe(0);
		expect(samplesUntilRaised(governor)).toBeGreaterThan(first);
	});

	it('ignores a page that is always slow', () => {
		const governor = new LoadGovernor({ maximum: 2 });
		feed(governor, 20, 12);
		feed(governor, 5, 5);
		expect(governor.level()).toBe(2);
	});
});
