import { describe, expect, it } from 'vitest';
import { FrameLoop } from '@ts/motion/loop/model';
import type { TFrameCostReport, TFrameLoopFrame } from '@ts/motion/loop/types';

function manualScheduler() {
	let pending: ((now: number) => void) | undefined;
	let clock = 0;
	return {
		schedule: (callback: (now: number) => void) => {
			pending = callback;
			return () => {
				if (pending === callback) pending = undefined;
			};
		},
		advance: (milliseconds: number) => {
			clock += milliseconds;
			const callback = pending;
			pending = undefined;
			callback?.(clock);
		},
		now: () => clock,
		get waiting() {
			return pending !== undefined;
		},
	};
}

describe('FrameLoop', () => {
	it('draws every frame with the elapsed seconds and keeps going', () => {
		const scheduler = manualScheduler();
		const frames: TFrameLoopFrame[] = [];
		const loop = new FrameLoop({ draw: (frame) => frames.push(frame), schedule: scheduler.schedule, now: scheduler.now });
		loop.start();
		scheduler.advance(16);
		scheduler.advance(16);
		expect(frames.map((frame) => frame.seconds)).toEqual([0.016, 0.032]);
		expect(frames[1].deltaSeconds).toBeCloseTo(0.016);
		expect(scheduler.waiting).toBe(true);
	});

	it('clamps long pauses', () => {
		const scheduler = manualScheduler();
		const frames: TFrameLoopFrame[] = [];
		new FrameLoop({ draw: (frame) => frames.push(frame), schedule: scheduler.schedule, now: scheduler.now, maximumDeltaSeconds: 0.05 }).start();
		scheduler.advance(5000);
		expect(frames[0].deltaSeconds).toBe(0.05);
	});

	it('caps the frames per second', () => {
		const scheduler = manualScheduler();
		let draws = 0;
		new FrameLoop({ draw: () => draws++, schedule: scheduler.schedule, now: scheduler.now, framesPerSecond: 30 }).start();
		for (let frame = 0; frame < 12; frame++) scheduler.advance(16.7);
		expect(draws).toBe(6);
	});

	it('meets the cap on average when the screen rate is not a multiple of it', () => {
		const scheduler = manualScheduler();
		let draws = 0;
		new FrameLoop({ draw: () => draws++, schedule: scheduler.schedule, now: scheduler.now, framesPerSecond: 60 }).start();
		for (let frame = 0; frame < 144; frame++) scheduler.advance(1000 / 144);
		expect(draws).toBeGreaterThanOrEqual(59);
		expect(draws).toBeLessThanOrEqual(61);
	});

	it('does not rush to catch up after a long pause', () => {
		const scheduler = manualScheduler();
		let draws = 0;
		new FrameLoop({ draw: () => draws++, schedule: scheduler.schedule, now: scheduler.now, framesPerSecond: 30 }).start();
		scheduler.advance(2000);
		for (let frame = 0; frame < 60; frame++) scheduler.advance(1000 / 60);
		expect(draws).toBeLessThanOrEqual(32);
	});

	it('changes the cap while running', () => {
		const scheduler = manualScheduler();
		let draws = 0;
		const loop = new FrameLoop({ draw: () => draws++, schedule: scheduler.schedule, now: scheduler.now, framesPerSecond: 10 });
		loop.start();
		for (let frame = 0; frame < 60; frame++) scheduler.advance(1000 / 60);
		expect(draws).toBeLessThanOrEqual(10);
		draws = 0;
		loop.setFramesPerSecond(undefined);
		for (let frame = 0; frame < 60; frame++) scheduler.advance(1000 / 60);
		expect(draws).toBe(60);
	});

	it('pauses at zero frames per second keeping the clock where it was, and still redraws on request', () => {
		const scheduler = manualScheduler();
		const frames: TFrameLoopFrame[] = [];
		const loop = new FrameLoop({ draw: (frame) => frames.push(frame), schedule: scheduler.schedule, now: scheduler.now });
		loop.start();
		scheduler.advance(16);
		loop.setFramesPerSecond(0);
		scheduler.advance(5000);
		expect(scheduler.waiting).toBe(false);
		expect(frames).toHaveLength(1);
		loop.setFramesPerSecond(undefined);
		scheduler.advance(16);
		expect(frames[1].seconds).toBeCloseTo(0.032);
		loop.setFramesPerSecond(0);
		loop.redraw();
		scheduler.advance(16);
		expect(frames).toHaveLength(3);
		expect(scheduler.waiting).toBe(false);
	});

	it('draws a first frame even when it starts paused', () => {
		const scheduler = manualScheduler();
		let draws = 0;
		new FrameLoop({ draw: () => draws++, schedule: scheduler.schedule, now: scheduler.now, framesPerSecond: 0 }).start();
		scheduler.advance(16);
		expect(draws).toBe(1);
	});

	it('draws once per redraw when not animated', () => {
		const scheduler = manualScheduler();
		let draws = 0;
		const loop = new FrameLoop({ draw: () => draws++, schedule: scheduler.schedule, now: scheduler.now, animated: false });
		loop.start();
		scheduler.advance(16);
		expect(draws).toBe(1);
		expect(scheduler.waiting).toBe(false);
		loop.redraw();
		scheduler.advance(16);
		expect(draws).toBe(2);
		loop.setAnimated(true);
		expect(scheduler.waiting).toBe(true);
	});

	it('reports the cost every interval and stops cleanly', () => {
		const scheduler = manualScheduler();
		const reports: TFrameCostReport[] = [];
		const loop = new FrameLoop({ draw: () => {}, schedule: scheduler.schedule, now: scheduler.now, report: (report) => reports.push(report), reportIntervalMilliseconds: 100 });
		loop.start();
		for (let frame = 0; frame < 10; frame++) scheduler.advance(20);
		expect(reports).toHaveLength(2);
		expect(reports[0].framesPerSecond).toBeCloseTo(50);
		loop.stop();
		expect(scheduler.waiting).toBe(false);
		expect(loop.running).toBe(false);
	});
});
