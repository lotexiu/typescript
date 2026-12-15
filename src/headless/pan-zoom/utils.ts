import type { TPoint } from '@ts/geometry/path/types';
import { TSize } from '../position/types';
import { TView } from './types';

/** Geometry of panning and zooming content inside a viewport. */
class PanZoomUtils {
	/** The view after multiplying the scale by `factor` (kept between the limits) so the point under `center` stays under it. */
	static zoomAt(view: TView, factor: number, center: TPoint, minimumScale: number, maximumScale: number): TView {
		const scale = Math.min(maximumScale, Math.max(minimumScale, view.scale * factor));
		const ratio = scale / view.scale;
		return { x: center.x - (center.x - view.x) * ratio, y: center.y - (center.y - view.y) * ratio, scale };
	}

	/** The view that shows all of `content` inside `viewport`, centered, never larger than the real size when `limit` is set. */
	static fit(content: TSize, viewport: TSize, minimumScale: number, maximumScale: number, limit = false): TView {
		const fitted = Math.min(viewport.width / content.width, viewport.height / content.height);
		const scale = Math.min(limit ? 1 : maximumScale, Math.max(minimumScale, fitted));
		return { x: (viewport.width - content.width * scale) / 2, y: (viewport.height - content.height * scale) / 2, scale };
	}

	/** The point of the content (in its own units) that is under a viewport point. */
	static contentPoint(view: TView, point: TPoint): TPoint {
		return { x: (point.x - view.x) / view.scale, y: (point.y - view.y) / view.scale };
	}
}

export { PanZoomUtils };
