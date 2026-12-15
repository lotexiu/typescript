import type { TPoint } from '@ts/geometry/path/types';
import { TDragLimits } from './types';

/** Geometry of dragging an element with a pointer, with no DOM. */
class DragUtils {
	/** Keeps `value` between `minimum` and `maximum`; when the range is inverted (element larger than the area) the minimum wins. */
	static clamp(value: number, minimum: number, maximum: number): number {
		return maximum < minimum ? minimum : Math.min(maximum, Math.max(minimum, value));
	}

	/** Distance from the element's corner to the pointer when the drag starts. */
	static grabOffset(pointer: TPoint, position: TPoint): TPoint {
		return { x: pointer.x - position.x, y: pointer.y - position.y };
	}

	/** Where the element's corner is when the pointer is at `pointer` and was grabbed at `grabOffset`. */
	static follow(pointer: TPoint, grabOffset: TPoint): TPoint {
		return { x: pointer.x - grabOffset.x, y: pointer.y - grabOffset.y };
	}

	/** Applies the axis lock to `next` (the locked axis keeps `current`) and then the bounds, using the element's size. */
	static constrain(next: TPoint, current: TPoint, limits: TDragLimits): TPoint {
		const { bounds, size, axis } = limits;
		const x = axis === 'vertical' ? current.x : next.x;
		const y = axis === 'horizontal' ? current.y : next.y;
		if (bounds === undefined) return { x, y };
		return {
			x: DragUtils.clamp(x, bounds.x, bounds.x + bounds.width - size.width),
			y: DragUtils.clamp(y, bounds.y, bounds.y + bounds.height - size.height),
		};
	}
}

export { DragUtils };
