import { FrameUtils } from '../frame/utils';
import type { TFrameScheduler } from '../frame/types';
import { FRAME_LOOP_DEFAULTS } from './declarations';
import type { TFrameLoopOptions } from './types';

/**
 * A drawing loop for animations and simulations: one `draw` per frame with the elapsed time, an optional cap on frames per second, a
 * clamp on long pauses, an on/off switch for animations and a periodic report of what drawing costs. It touches no DOM, so it runs the same
 * on the main thread and inside a Web Worker.
 * @example
 * const loop = new FrameLoop({ draw: ({ seconds, deltaSeconds }) => render(seconds, deltaSeconds), framesPerSecond: 30, report: console.log })
 * loop.start()
 * loop.setAnimated(false) // keeps the last frame; redraw() draws one more
 */
class FrameLoop {
	readonly #options: TFrameLoopOptions;
	readonly #schedule: TFrameScheduler;
	readonly #now: () => number;
	readonly #interval: number;
	#animated: boolean;
	#cancel: (() => void) | undefined;
	#running = false;
	#started = 0;
	#previous = 0;
	#costSum = 0;
	#costFrames = 0;
	#costWindowStart = 0;

	constructor(options: TFrameLoopOptions) {
		this.#options = options;
		this.#schedule = options.schedule ?? FrameUtils.schedule;
		this.#now = options.now ?? FrameUtils.now;
		this.#interval = options.framesPerSecond === undefined ? 0 : FRAME_LOOP_DEFAULTS.MILLISECONDS_PER_SECOND / options.framesPerSecond;
		this.#animated = options.animated ?? true;
	}

	/** Whether the loop keeps drawing by itself. */
	get animated(): boolean {
		return this.#animated;
	}

	/** Whether `start` was called and `stop` was not. */
	get running(): boolean {
		return this.#running;
	}

	/** Starts the loop: the first draw comes on the next frame. Does nothing if it is already running. */
	start(): void {
		if (this.#running) return;
		this.#running = true;
		const now = this.#now();
		this.#started = now;
		this.#previous = now;
		this.#costWindowStart = now;
		this.#costSum = 0;
		this.#costFrames = 0;
		this.#request();
	}

	/** Stops the loop and cancels the frame it was waiting for. */
	stop(): void {
		this.#running = false;
		this.#cancel?.();
		this.#cancel = undefined;
	}

	/** Turns continuous drawing on or off. Turning it on resumes the loop; turning it off lets the pending frame be the last. */
	setAnimated(value: boolean): void {
		this.#animated = value;
		if (value && this.#running) this.#request();
	}

	/** Asks for one more draw on the next frame, for when `animated` is off and something changed. */
	redraw(): void {
		if (this.#running) this.#request();
	}

	#request(): void {
		this.#cancel?.();
		this.#cancel = this.#schedule((now) => this.#tick(now));
	}

	#tick(now: number): void {
		this.#cancel = undefined;
		if (!this.#running) return;
		const due = !this.#animated || now - this.#previous >= this.#interval - FRAME_LOOP_DEFAULTS.PACING_TOLERANCE_MILLISECONDS;
		if (due) this.#draw(now);
		if (this.#animated) this.#request();
	}

	#draw(now: number): void {
		const maximum = this.#options.maximumDeltaSeconds ?? FRAME_LOOP_DEFAULTS.MAX_DELTA_SECONDS;
		const deltaSeconds = Math.min((now - this.#previous) / FRAME_LOOP_DEFAULTS.MILLISECONDS_PER_SECOND, maximum);
		this.#previous = now;
		const drawStart = this.#now();
		this.#options.draw({ now, seconds: (now - this.#started) / FRAME_LOOP_DEFAULTS.MILLISECONDS_PER_SECOND, deltaSeconds });
		this.#costSum += this.#now() - drawStart;
		this.#costFrames += 1;
		const elapsed = now - this.#costWindowStart;
		if (elapsed >= (this.#options.reportIntervalMilliseconds ?? FRAME_LOOP_DEFAULTS.REPORT_INTERVAL_MILLISECONDS)) {
			this.#options.report?.({ milliseconds: this.#costSum / this.#costFrames, framesPerSecond: (this.#costFrames * FRAME_LOOP_DEFAULTS.MILLISECONDS_PER_SECOND) / elapsed });
			this.#costSum = 0;
			this.#costFrames = 0;
			this.#costWindowStart = now;
		}
	}
}

export { FrameLoop };
