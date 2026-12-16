import { TColor, TColorFormat, TColorSpaceId, TContrastMetric } from './types';

/**
 * Shortcuts over `Color` for what palettes need every time: turning a color into a string that is safe to use
 * (always inside the gamut by default), changing its opacity, measuring contrast and mixing.
 */
class ColorUtils {
	/** `#rrggbb`, or `#rrggbbaa` when `alpha < 1`. Out-of-gamut colors are gamut-mapped, not clipped. */
	static toHex(color: TColor, alpha = 1): string {
		return ColorUtils.withAlpha(color, alpha).toString({ format: 'hex' });
	}

	/** Same color as a CSS-style string in the given format (default `rgb`). */
	static toString(color: TColor, format: TColorFormat = 'rgb'): string {
		if (format === 'hex') return ColorUtils.toHex(color);
		const spaces = { rgb: 'srgb', hsl: 'hsl', oklch: 'oklch', p3: 'p3' } as const;
		return color.to(spaces[format]).toString();
	}

	/** Copy of `color` with the given alpha (`0..1`). */
	static withAlpha(color: TColor, alpha: number): TColor {
		const copy = color.clone();
		if (Number.isNaN(alpha)) throw new RangeError('Transparência inválida: NaN');
		copy.alpha = Math.min(1, Math.max(0, alpha));
		return copy;
	}

	/** Contrast of `foreground` over `background` by `metric` (default WCAG 2.1, `1..21`). APCA is polarity-aware, so order matters there; its sign is dropped. */
	static contrast(foreground: TColor, background: TColor, metric: TContrastMetric = 'WCAG21'): number {
		if (typeof metric === 'function') return metric(foreground, background);
		const value = foreground.contrast(background, metric);
		return metric === 'APCA' ? Math.abs(value) : value;
	}

	/** Interpolation between two colors (`amount` `0..1`) in a perceptual space. */
	static mix(from: TColor, to: TColor, amount = 0.5, space: TColorSpaceId = 'oklch'): TColor {
		return from.mix(to, amount, { space });
	}
}

export { ColorUtils };
