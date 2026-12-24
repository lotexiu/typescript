import type { TFrameScheduler } from '../frame/types';

/** What `FrameLoop` hands to `draw` each frame. */
type TFrameLoopFrame = {
	/** The scheduler's clock, in milliseconds. */
	readonly now: number;
	/** Seconds since the loop started. */
	readonly seconds: number;
	/** Seconds since the previous draw, never above `maximumDeltaSeconds` (a hidden tab must not teleport the simulation). */
	readonly deltaSeconds: number;
};

/** How much a loop costs, averaged over one report interval. */
type TFrameCostReport = {
	/** Average time `draw` took, in milliseconds. */
	readonly milliseconds: number;
	/** Draws per second in the interval. */
	readonly framesPerSecond: number;
};

/** Options of `FrameLoop`. */
type TFrameLoopOptions = {
	/** Called for every frame that is drawn. */
	readonly draw: (frame: TFrameLoopFrame) => void;
	/** Cap on draws per second, met on average even when the screen's rate is not a multiple of it. Default: every frame the scheduler gives. `0` pauses after the first draw, keeping the last one. Change it later with `setFramesPerSecond`. */
	readonly framesPerSecond?: number;
	/** Whether the loop keeps going; when `false` it draws once per `redraw()`. Default `true`. */
	readonly animated?: boolean;
	/** Largest `deltaSeconds` passed to `draw`. Default `0.05`. */
	readonly maximumDeltaSeconds?: number;
	/** Where frames come from. Default `FrameUtils.schedule` (works in workers too). */
	readonly schedule?: TFrameScheduler;
	/** Clock used to time `draw`, in milliseconds. Default `FrameUtils.now`. */
	readonly now?: () => number;
	/** Receives the cost of the loop every `reportIntervalMilliseconds`. */
	readonly report?: (report: TFrameCostReport) => void;
	/** How often `report` is called. Default `500`. */
	readonly reportIntervalMilliseconds?: number;
};

export type { TFrameLoopFrame, TFrameCostReport, TFrameLoopOptions };
