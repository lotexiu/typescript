import type { Computed } from '@tsr-node/computed/model';
import { computed } from '@tsr-node/computed/model';
import { Signal, signal } from '@tsr-node/signal/model';
import { LOAD_GOVERNOR_DEFAULTS, MAXIMUM_SAMPLES_TO_RAISE, RECENT_RATES_KEPT, SAMPLES_THAT_JUDGE_A_RAISE } from './declarations';
import type { TLoadGovernorOptions } from './types';

/**
 * Trades quality for smoothness by measuring: feed it the frame rate (or any "higher is better" rate) at a steady interval and draw
 * according to `level`. It goes down one level after repeated drops and carefully back up once the rate holds; a raise that makes the rate
 * drop again makes it wait longer before the next try, so it does not flicker between two levels. Rates are compared with the best recent
 * one, so it needs no target and works on 60, 120 or 144 Hz screens.
 * @example
 * const governor = new LoadGovernor({ maximum: 3 })
 * setInterval(() => governor.sample(framesInTheLastHalfSecond * 2), 500)
 * const particles = computed(() => [50, 200, 800, 2000][governor.level()])
 */
class LoadGovernor {
	/** Highest level. */
	readonly maximum: number;
	/** Current level, from `0` (lightest) to `maximum`. */
	readonly level: Computed<number>;
	readonly #level: Signal<number>;
	readonly #settings: Required<TLoadGovernorOptions>;
	#rates: number[] = [];
	#drops = 0;
	#steady = 0;
	#required: number;
	#samplesSinceRaise = Infinity;

	constructor(options: TLoadGovernorOptions) {
		this.#settings = {
			maximum: options.maximum,
			dropRatio: options.dropRatio ?? LOAD_GOVERNOR_DEFAULTS.DROP_RATIO,
			recoverRatio: options.recoverRatio ?? LOAD_GOVERNOR_DEFAULTS.RECOVER_RATIO,
			dropsToLower: options.dropsToLower ?? LOAD_GOVERNOR_DEFAULTS.DROPS_TO_LOWER,
			samplesToRaise: options.samplesToRaise ?? LOAD_GOVERNOR_DEFAULTS.SAMPLES_TO_RAISE,
			minimumPeak: options.minimumPeak ?? LOAD_GOVERNOR_DEFAULTS.MINIMUM_PEAK,
		};
		this.maximum = options.maximum;
		this.#required = this.#settings.samplesToRaise;
		this.#level = signal(options.maximum);
		this.level = computed(() => this.#level());
	}

	/** Records one measured rate. */
	sample(rate: number): void {
		this.#samplesSinceRaise += 1;
		this.#rates.push(rate);
		if (this.#rates.length > RECENT_RATES_KEPT) this.#rates.shift();
		const peak = Math.max(...this.#rates);
		if (peak < this.#settings.minimumPeak || this.#rates.length < RECENT_RATES_KEPT / 2) return;
		if (rate < peak * this.#settings.dropRatio) this.#noteDrop();
		else this.#noteSteady(rate >= peak * this.#settings.recoverRatio);
	}

	/** Goes back to `maximum` and forgets every sample, e.g. after the page was hidden. */
	reset(): void {
		this.#rates = [];
		this.#drops = 0;
		this.#steady = 0;
		this.#required = this.#settings.samplesToRaise;
		this.#samplesSinceRaise = Infinity;
		this.#level.set(this.maximum);
	}

	#noteDrop(): void {
		const level = Signal.untracked(this.#level);
		this.#steady = 0;
		this.#drops += 1;
		if (this.#drops < this.#settings.dropsToLower || level === 0) return;
		if (this.#samplesSinceRaise <= SAMPLES_THAT_JUDGE_A_RAISE) this.#required = Math.min(this.#required * 2, MAXIMUM_SAMPLES_TO_RAISE);
		this.#level.set(level - 1);
		this.#drops = 0;
		this.#rates = [];
	}

	#noteSteady(recovered: boolean): void {
		const level = Signal.untracked(this.#level);
		this.#drops = 0;
		if (!recovered || level >= this.maximum) {
			this.#steady = 0;
			return;
		}
		this.#steady += 1;
		if (this.#steady < this.#required) return;
		this.#level.set(level + 1);
		this.#steady = 0;
		this.#samplesSinceRaise = 0;
	}
}

export { LoadGovernor };
