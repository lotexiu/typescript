/** How hand-drawn a sketch path looks. */
type TSketchOptions = {
	/** Farthest a point strays from the straight line, in path units. Default `1.6`. */
	readonly jitter?: number;
	/** Distance between the points that wobble: smaller is shakier. Default `40`. */
	readonly segmentLength?: number;
	/** How far a stroke may run past a corner, like a pen that did not stop in time. Default `3`. */
	readonly overshoot?: number;
	/** Same seed, same drawing. Default `1`. */
	readonly seed?: number | string;
};

export type { TSketchOptions };
