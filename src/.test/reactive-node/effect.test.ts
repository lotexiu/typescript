import { describe, it, expect } from 'vitest';
import { computed } from '@tsr-node/computed/model';
import { effect } from '@tsr-node/effect/model';
import { Signal, signal } from '@tsr-node/signal/model';

describe('effect', () => {
	it('runs now and after each change of what it read', () => {
		const count = signal(1);
		const seen: number[] = [];
		const stop = effect(() => {
			seen.push(count());
		});
		count.set(2);
		count.set(2);
		stop();
		count.set(3);
		expect(seen).toEqual([1, 2]);
	});

	it('runs once per batch and ignores a computed that did not change', () => {
		const first = signal(1);
		const second = signal(1);
		const isPositive = computed(() => first() + second() > 0);
		let runs = 0;
		effect(() => {
			isPositive();
			runs++;
		});
		Signal.batch(() => {
			first.set(5);
			second.set(6);
		});
		expect(runs).toBe(1);
		first.set(-100);
		expect(runs).toBe(2);
	});

	it('runs the cleanup before the next run and when stopped', () => {
		const name = signal('a');
		const log: string[] = [];
		const stop = effect(() => {
			const current = name();
			log.push(`run ${current}`);
			return () => log.push(`clean ${current}`);
		});
		name.set('b');
		stop();
		stop();
		expect(log).toEqual(['run a', 'clean a', 'run b', 'clean b']);
	});

	it('follows only the dependencies of the last run', () => {
		const useFirst = signal(true);
		const first = signal(1);
		const second = signal(2);
		const seen: number[] = [];
		effect(() => {
			seen.push(useFirst() ? first() : second());
		});
		useFirst.set(false);
		first.set(10);
		second.set(20);
		expect(seen).toEqual([1, 2, 20]);
	});

	it('may write signals, and settles when it changes what it reads', () => {
		const count = signal(0);
		const mirror = signal(0);
		const seen: number[] = [];
		effect(() => {
			if (count() < 3) count.set(count() + 1);
		});
		effect(() => mirror.set(count() * 2));
		mirror.subscribe((value) => seen.push(value));
		expect(count()).toBe(3);
		count.set(0);
		expect(count()).toBe(3);
		expect(mirror()).toBe(6);
	});

	it('sees a write it makes through a computed', () => {
		const source = signal(1);
		const doubled = computed(() => source() * 2);
		const seen: number[] = [];
		effect(() => {
			seen.push(doubled());
			if (source() < 3) source.set(source() + 1);
		});
		expect(seen).toEqual([2, 4, 6]);
	});

	it('stops a loop with an error and keeps working afterwards', () => {
		const count = signal(0);
		const enabled = signal(false);
		let runs = 0;
		effect(() => {
			runs++;
			if (enabled()) count.set(count() + 1);
		});
		expect(() => enabled.set(true)).toThrow(/effect/i);
		expect(runs).toBeLessThan(110);
		enabled.set(false);
		const settled = runs;
		count.set(-1);
		expect(runs).toBe(settled);
	});

	it('breaks a loop between two effects', () => {
		const ping = signal(0);
		const pong = signal(0);
		effect(() => {
			if (ping() > 0) pong.set(ping() + 1);
		});
		effect(() => {
			if (pong() > 0) ping.set(pong() + 1);
		});
		expect(() => ping.set(1)).toThrow(/effect/i);
	});

	it('can stop itself while running', () => {
		const count = signal(0);
		const log: string[] = [];
		const stop: () => void = effect(() => {
			const current = count();
			if (current === 1) stop();
			log.push(`run ${current}`);
			return () => log.push(`clean ${current}`);
		});
		count.set(1);
		count.set(2);
		expect(log).toEqual(['run 0', 'clean 0', 'run 1', 'clean 1']);
	});

	it('propagates an error of the first run and leaves nothing behind', () => {
		const source = signal(1);
		let runs = 0;
		expect(() =>
			effect(() => {
				runs++;
				source();
				throw new Error('boom');
			})
		).toThrow('boom');
		source.set(2);
		expect(runs).toBe(1);
	});

	it('runs again after a later run throws', () => {
		const source = signal(1);
		const seen: number[] = [];
		effect(() => {
			const value = source();
			if (value === 2) throw new Error('boom');
			seen.push(value);
		});
		expect(() => source.set(2)).toThrow('boom');
		source.set(3);
		expect(seen).toEqual([1, 3]);
	});

	it('recovers when a computed it reads throws', () => {
		const source = signal(1);
		const checked = computed(() => {
			if (source() === 2) throw new Error('boom');
			return source();
		});
		const seen: number[] = [];
		effect(() => {
			seen.push(checked());
		});
		expect(() => source.set(2)).toThrow('boom');
		source.set(3);
		expect(seen).toEqual([1, 3]);
	});

	it('still forbids writing inside a computed read by an effect', () => {
		const target = signal(0);
		const invalid = computed(() => {
			target.set(1);
			return 1;
		});
		expect(() =>
			effect(() => {
				invalid();
			})
		).toThrow();
		expect(target()).toBe(0);
	});

	it('does not track what the cleanup reads, and can start inside a listener', () => {
		const trigger = signal(0);
		const other = signal(0);
		let runs = 0;
		trigger.subscribe(() => {
			effect(() => {
				trigger();
				runs++;
				return () => other();
			});
		});
		trigger.set(1);
		other.set(1);
		expect(runs).toBe(1);
	});
});
