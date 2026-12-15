/**
 * @internal
 */
const PAN_ZOOM_DEFAULTS = {
	MINIMUM_SCALE: 0.05,
	MAXIMUM_SCALE: 20,
	BUTTON_FACTOR: 1.25,
	PAN_STEP: 40,
} as const;

/**
 * @internal
 */
const INITIAL_VIEW = { x: 0, y: 0, scale: 1 } as const;

export { PAN_ZOOM_DEFAULTS, INITIAL_VIEW };
