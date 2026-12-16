import type { TColorChannels } from '../../types';
import {
	XYZ_TO_LMS,
	LMS_TO_XYZ,
	LMS_TO_OKLAB,
	OKLAB_TO_LMS,
	D50_WHITE,
	LAB_EPSILON,
	LAB_EPSILON_ROOT,
	LAB_KAPPA,
	type TMatrix,
} from './declarations';

/** @internal */
class ColorConversionUtils {
	static numeric(channels: TColorChannels): [number, number, number] {
		return [channels[0] ?? 0, channels[1] ?? 0, channels[2] ?? 0];
	}

	static multiply(matrix: TMatrix, channels: TColorChannels): [number, number, number] {
		const [first, second, third] = ColorConversionUtils.numeric(channels);
		return [
			matrix[0][0] * first + matrix[0][1] * second + matrix[0][2] * third,
			matrix[1][0] * first + matrix[1][1] * second + matrix[1][2] * third,
			matrix[2][0] * first + matrix[2][1] * second + matrix[2][2] * third,
		];
	}

	static encodeGamma(channels: TColorChannels): TColorChannels {
		return ColorConversionUtils.numeric(channels).map((value) => {
			const sign = value < 0 ? -1 : 1;
			const magnitude = value * sign;
			return magnitude > 0.0031308 ? sign * (1.055 * magnitude ** (1 / 2.4) - 0.055) : 12.92 * value;
		}) as TColorChannels;
	}

	static decodeGamma(channels: TColorChannels): TColorChannels {
		return ColorConversionUtils.numeric(channels).map((value) => {
			const sign = value < 0 ? -1 : 1;
			const magnitude = value * sign;
			return magnitude <= 0.04045 ? value / 12.92 : sign * ((magnitude + 0.055) / 1.055) ** 2.4;
		}) as TColorChannels;
	}

	static toPolar(channels: TColorChannels, achromaticLimit: number): TColorChannels {
		const [lightness, greenRed, blueYellow] = ColorConversionUtils.numeric(channels);
		const isAchromatic = Math.abs(greenRed) < achromaticLimit && Math.abs(blueYellow) < achromaticLimit;
		if (isAchromatic) return [lightness, 0, null];
		const hue = (Math.atan2(blueYellow, greenRed) * 180) / Math.PI;
		return [lightness, Math.sqrt(greenRed ** 2 + blueYellow ** 2), ((hue % 360) + 360) % 360];
	}

	static fromPolar([lightness, chroma, hue]: TColorChannels): TColorChannels {
		if (hue === null) return [lightness, null, null];
		const radius = Math.max(0, chroma ?? 0);
		return [lightness, radius * Math.cos((hue * Math.PI) / 180), radius * Math.sin((hue * Math.PI) / 180)];
	}

	static xyzToLab(channels: TColorChannels): TColorChannels {
		const [first, second, third] = ColorConversionUtils.numeric(channels).map((value, index) => {
			const relative = value / D50_WHITE[index];
			return relative > LAB_EPSILON ? Math.cbrt(relative) : (LAB_KAPPA * relative + 16) / 116;
		});
		return [116 * second - 16, 500 * (first - second), 200 * (second - third)];
	}

	static labToXyz(channels: TColorChannels): TColorChannels {
		const [lightness, greenRed, blueYellow] = ColorConversionUtils.numeric(channels);
		const middle = (lightness + 16) / 116;
		const first = greenRed / 500 + middle;
		const third = middle - blueYellow / 200;
		const relative = [
			first > LAB_EPSILON_ROOT ? Math.pow(first, 3) : (116 * first - 16) / LAB_KAPPA,
			lightness > 8 ? Math.pow((lightness + 16) / 116, 3) : lightness / LAB_KAPPA,
			third > LAB_EPSILON_ROOT ? Math.pow(third, 3) : (116 * third - 16) / LAB_KAPPA,
		];
		return relative.map((value, index) => value * D50_WHITE[index]) as TColorChannels;
	}

	static xyzToOklab(channels: TColorChannels): TColorChannels {
		const [long, medium, short] = ColorConversionUtils.multiply(XYZ_TO_LMS, channels);
		return ColorConversionUtils.multiply(LMS_TO_OKLAB, [Math.cbrt(long), Math.cbrt(medium), Math.cbrt(short)]);
	}

	static oklabToXyz(channels: TColorChannels): TColorChannels {
		const [long, medium, short] = ColorConversionUtils.multiply(OKLAB_TO_LMS, channels);
		return ColorConversionUtils.multiply(LMS_TO_XYZ, [long ** 3, medium ** 3, short ** 3]);
	}

	static hueOf(red: number, green: number, blue: number): number | null {
		const highest = Math.max(red, green, blue);
		const difference = highest - Math.min(red, green, blue);
		if (difference === 0) return null;
		if (highest === red) return ((green - blue) / difference + (green < blue ? 6 : 0)) * 60;
		if (highest === green) return ((blue - red) / difference + 2) * 60;
		return ((red - green) / difference + 4) * 60;
	}

	static wrapHue(hue: number): number {
		const remainder = hue % 360;
		return remainder < 0 ? remainder + 360 : remainder;
	}

	static srgbToHsl(channels: TColorChannels): TColorChannels {
		const [red, green, blue] = ColorConversionUtils.numeric(channels);
		const highest = Math.max(red, green, blue);
		const lowest = Math.min(red, green, blue);
		const lightness = (lowest + highest) / 2;
		let hue = ColorConversionUtils.hueOf(red, green, blue);
		let saturation = 0;
		if (highest !== lowest) saturation = lightness === 0 || lightness === 1 ? 0 : (highest - lightness) / Math.min(lightness, 1 - lightness);
		if (saturation < 0) {
			hue = (hue ?? 0) + 180;
			saturation = Math.abs(saturation);
		}
		if (hue !== null && hue >= 360) hue -= 360;
		return [hue, saturation * 100, lightness * 100];
	}

	static hslToSrgb(channels: TColorChannels): TColorChannels {
		const [hue, saturation, lightness] = ColorConversionUtils.numeric(channels);
		const turn = ColorConversionUtils.wrapHue(hue);
		const amplitude = (saturation / 100) * Math.min(lightness / 100, 1 - lightness / 100);
		const channel = (offset: number) => {
			const position = (offset + turn / 30) % 12;
			return lightness / 100 - amplitude * Math.max(-1, Math.min(position - 3, 9 - position, 1));
		};
		return [channel(0), channel(8), channel(4)];
	}

	static srgbToHsv(channels: TColorChannels): TColorChannels {
		const [red, green, blue] = ColorConversionUtils.numeric(channels);
		const highest = Math.max(red, green, blue);
		const difference = highest - Math.min(red, green, blue);
		let hue = ColorConversionUtils.hueOf(red, green, blue);
		if (hue !== null && hue >= 360) hue -= 360;
		return [hue, (highest ? difference / highest : 0) * 100, highest * 100];
	}

	static hsvToSrgb(channels: TColorChannels): TColorChannels {
		const [hue, saturation, value] = ColorConversionUtils.numeric(channels);
		const turn = ColorConversionUtils.wrapHue(hue);
		const channel = (offset: number) => {
			const position = (offset + turn / 60) % 6;
			return value / 100 - (value / 100) * (saturation / 100) * Math.max(0, Math.min(position, 4 - position, 1));
		};
		return [channel(5), channel(3), channel(1)];
	}

	static hsvToHwb([hue, saturation, value]: TColorChannels): TColorChannels {
		return [hue, ((value ?? 0) * (100 - (saturation ?? 0))) / 100, 100 - (value ?? 0)];
	}

	static hwbToHsv(channels: TColorChannels): TColorChannels {
		const [hue, whiteness, blackness] = ColorConversionUtils.numeric(channels);
		const white = whiteness / 100;
		const black = blackness / 100;
		if (white + black >= 1) return [hue, 0, (white / (white + black)) * 100];
		const value = 1 - black;
		return [hue, (value === 0 ? 0 : 1 - white / value) * 100, value * 100];
	}
}

export { ColorConversionUtils };
