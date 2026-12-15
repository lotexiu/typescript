import { DragUtils } from '../drag/utils';
import { TRect } from '../position/types';
import type { TPoint } from '@ts/geometry/path/types';
import { TResizeDirection, TWindowLimits } from './types';

/** Geometry of moving and resizing a window, with no DOM. */
class WindowFrameUtils {
	/** Keeps a rectangle inside the bounds and no smaller than the minimum (the minimum wins when the bounds are smaller). */
	static fit(rect: TRect, limits: TWindowLimits): TRect {
		const { bounds, minimum } = limits;
		const width = Math.max(minimum.width, bounds === undefined ? rect.width : Math.min(rect.width, bounds.width));
		const height = Math.max(minimum.height, bounds === undefined ? rect.height : Math.min(rect.height, bounds.height));
		if (bounds === undefined) return { x: rect.x, y: rect.y, width, height };
		return {
			x: DragUtils.clamp(rect.x, bounds.x, bounds.x + bounds.width - width),
			y: DragUtils.clamp(rect.y, bounds.y, bounds.y + bounds.height - height),
			width,
			height,
		};
	}

	/** The rectangle moved by a pointer distance, kept inside the bounds. */
	static move(start: TRect, delta: TPoint, limits: TWindowLimits): TRect {
		return WindowFrameUtils.fit({ ...start, x: start.x + delta.x, y: start.y + delta.y }, limits);
	}

	/** The rectangle after dragging an edge or corner by a pointer distance; the opposite edges stay still and the minimum size holds. */
	static resize(start: TRect, direction: TResizeDirection, delta: TPoint, limits: TWindowLimits): TRect {
		const { bounds, minimum } = limits;
		const farthestRight = bounds === undefined ? Number.POSITIVE_INFINITY : bounds.x + bounds.width;
		const farthestBottom = bounds === undefined ? Number.POSITIVE_INFINITY : bounds.y + bounds.height;
		const nearestLeft = bounds?.x ?? Number.NEGATIVE_INFINITY;
		const nearestTop = bounds?.y ?? Number.NEGATIVE_INFINITY;
		let left = start.x;
		let top = start.y;
		let right = start.x + start.width;
		let bottom = start.y + start.height;
		if (direction.includes('e')) right = DragUtils.clamp(right + delta.x, left + minimum.width, farthestRight);
		if (direction.includes('w')) left = DragUtils.clamp(left + delta.x, nearestLeft, right - minimum.width);
		if (direction.includes('s')) bottom = DragUtils.clamp(bottom + delta.y, top + minimum.height, farthestBottom);
		if (direction.includes('n')) top = DragUtils.clamp(top + delta.y, nearestTop, bottom - minimum.height);
		return { x: left, y: top, width: right - left, height: bottom - top };
	}
}

export { WindowFrameUtils };
