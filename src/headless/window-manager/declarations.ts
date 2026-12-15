/**
 * @internal
 */
const WINDOW_MANAGER_DEFAULTS = {
	CASCADE_STEP: 32,
	CASCADE_LIMIT: 8,
} as const;

/**
 * @internal
 */
const DEFAULT_WINDOW_SIZE = { width: 480, height: 320 } as const;

export { WINDOW_MANAGER_DEFAULTS, DEFAULT_WINDOW_SIZE };
