import type { TPoint } from '@ts/geometry/path/types';
import { TRect } from '../position/types';
import { WINDOW_PLACEMENT_STEPS, WINDOW_SNAP_DEFAULTS } from './declarations';
import { TWindowPlacement, TWindowPlacementStep } from './types';

/** The geometry of snapping a window to halves and quarters of an area, with no DOM. `WindowFrame` uses it; call it directly for a layout of your own. */
class WindowSnapUtils {
	/** The rectangle a placement fills. Opposite zones share the exact edge, so odd sizes leave no gap. */
	static rect(placement: TWindowPlacement, area: TRect): TRect {
		if (placement === 'maximized') return area;
		const leftWidth = Math.floor(area.width / 2);
		const topHeight = Math.floor(area.height / 2);
		const horizontal = placement.endsWith('right') ? { x: area.x + leftWidth, width: area.width - leftWidth } : { x: area.x, width: leftWidth };
		if (placement.startsWith('top')) return { ...horizontal, y: area.y, height: topHeight };
		if (placement.startsWith('bottom')) return { ...horizontal, y: area.y + topHeight, height: area.height - topHeight };
		return { ...horizontal, y: area.y, height: area.height };
	}

	/**
	 * The placement a window dropped at `pointer` takes: the sides give halves, the ends of the sides give quarters, the top maximizes,
	 * and anywhere else (the bottom included) gives `undefined`.
	 */
	static placementAt(pointer: TPoint, area: TRect): TWindowPlacement | undefined {
		const reach = WINDOW_SNAP_DEFAULTS.EDGE_REACH;
		const atLeft = pointer.x <= area.x + reach;
		const atRight = pointer.x >= area.x + area.width - reach;
		if (!atLeft && !atRight) return pointer.y <= area.y + reach ? 'maximized' : undefined;
		const side = atLeft ? 'left' : 'right';
		const share = (pointer.y - area.y) / area.height;
		if (share <= WINDOW_SNAP_DEFAULTS.CORNER_SHARE) return `top-${side}`;
		return share >= 1 - WINDOW_SNAP_DEFAULTS.CORNER_SHARE ? `bottom-${side}` : side;
	}

	/** What an arrow key does to a window in `current` (`undefined` when it is in its place). `undefined` when the key changes nothing. */
	static step(current: TWindowPlacement | undefined, key: string): TWindowPlacementStep | undefined {
		return WINDOW_PLACEMENT_STEPS[current ?? 'free'][key];
	}
}

export { WindowSnapUtils };
