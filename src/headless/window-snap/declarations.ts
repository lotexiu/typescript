import { KEYS } from '../declarations';
import { TWindowPlacement, TWindowPlacementStep } from './types';

/**
 * @internal
 */
const WINDOW_SNAP_DEFAULTS = {
	EDGE_REACH: 8,
	CORNER_SHARE: 0.25,
} as const;

/**
 * @internal
 */
const WINDOW_PLACEMENT_STEPS: Readonly<Record<TWindowPlacement | 'free', Readonly<Partial<Record<string, TWindowPlacementStep>>>>> = {
	free: { [KEYS.ARROW_LEFT]: 'left', [KEYS.ARROW_RIGHT]: 'right', [KEYS.ARROW_UP]: 'maximized', [KEYS.ARROW_DOWN]: 'minimized' },
	maximized: { [KEYS.ARROW_LEFT]: 'left', [KEYS.ARROW_RIGHT]: 'right', [KEYS.ARROW_DOWN]: 'restored' },
	left: { [KEYS.ARROW_RIGHT]: 'restored', [KEYS.ARROW_UP]: 'top-left', [KEYS.ARROW_DOWN]: 'bottom-left' },
	right: { [KEYS.ARROW_LEFT]: 'restored', [KEYS.ARROW_UP]: 'top-right', [KEYS.ARROW_DOWN]: 'bottom-right' },
	'top-left': { [KEYS.ARROW_RIGHT]: 'top-right', [KEYS.ARROW_UP]: 'maximized', [KEYS.ARROW_DOWN]: 'left' },
	'top-right': { [KEYS.ARROW_LEFT]: 'top-left', [KEYS.ARROW_UP]: 'maximized', [KEYS.ARROW_DOWN]: 'right' },
	'bottom-left': { [KEYS.ARROW_RIGHT]: 'bottom-right', [KEYS.ARROW_UP]: 'left', [KEYS.ARROW_DOWN]: 'minimized' },
	'bottom-right': { [KEYS.ARROW_LEFT]: 'bottom-left', [KEYS.ARROW_UP]: 'right', [KEYS.ARROW_DOWN]: 'minimized' },
};

export { WINDOW_SNAP_DEFAULTS, WINDOW_PLACEMENT_STEPS };
