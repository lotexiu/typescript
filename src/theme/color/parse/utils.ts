import type { TColorChannels, TColorData, TColorSpaceId } from '../types';
import { ANGLE_UNITS, CHANNEL_GRAMMARS, COLOR_SYNTAX, FUNCTION_SPACES, NAMED_COLORS, PREDEFINED_GRAMMAR, PREDEFINED_SPACES } from './declarations';
import type { TChannelGrammar } from './types';

/** @internal */
class ColorParseUtils {
	static parse(text: string): Required<TColorData> {
		const source = String(text).trim();
		const data = ColorParseUtils.#hexadecimal(source) ?? ColorParseUtils.#keyword(source) ?? ColorParseUtils.#cssFunction(source);
		if (data === undefined) throw new TypeError(`Cor não reconhecida: ${text}`);
		return data;
	}

	static #hexadecimal(source: string): Required<TColorData> | undefined {
		if (!COLOR_SYNTAX.HEXADECIMAL.test(source)) return undefined;
		let digits = source.slice(1);
		if (digits.length <= 4) digits = [...digits].map((digit) => digit + digit).join('');
		const [red, green, blue, alpha = 1] = digits.match(/../g)!.map((pair) => parseInt(pair, 16) / 255);
		return { space: 'srgb', coords: [red, green, blue], alpha };
	}

	static #keyword(source: string): Required<TColorData> | undefined {
		if (!COLOR_SYNTAX.KEYWORD.test(source)) return undefined;
		const name = source.toLowerCase();
		if (name === 'transparent') return { space: 'srgb', coords: [0, 0, 0], alpha: 0 };
		return Object.hasOwn(NAMED_COLORS, name) ? ColorParseUtils.#hexadecimal(`#${NAMED_COLORS[name]}`) : undefined;
	}

	static #cssFunction(source: string): Required<TColorData> | undefined {
		const match = COLOR_SYNTAX.FUNCTION.exec(source);
		if (match === null) return undefined;
		const name = match[1].toLowerCase();
		const tokens = match[2].replace(/\//g, ' ').split(COLOR_SYNTAX.SEPARATOR).filter(Boolean);
		const spaces = name === 'color' ? PREDEFINED_SPACES : FUNCTION_SPACES;
		const spaceName = name === 'color' ? (tokens.shift() ?? '').toLowerCase() : name;
		if (!Object.hasOwn(spaces, spaceName) || tokens.length < 3 || tokens.length > 4) return undefined;
		const space: TColorSpaceId = spaces[spaceName];
		const grammars = name === 'color' ? PREDEFINED_GRAMMAR : CHANNEL_GRAMMARS[space];
		const coords = grammars.map((grammar, index) => ColorParseUtils.#channel(tokens[index], grammar)) as TColorChannels;
		return { space, coords, alpha: tokens.length === 4 ? ColorParseUtils.#alpha(tokens[3]) : 1 };
	}

	static #channel(token: string, grammar: TChannelGrammar): number | null {
		if (token.toLowerCase() === 'none') return null;
		const dimension = COLOR_SYNTAX.DIMENSION.exec(token);
		const unit = dimension?.[2].toLowerCase();
		const value = ColorParseUtils.#number(dimension?.[1] ?? token);
		if (grammar.isHue) {
			if (unit === '%') throw new TypeError(`Matiz não aceita porcentagem: ${token}`);
			return unit === undefined ? value : value * ANGLE_UNITS[unit];
		}
		if (unit === undefined) return grammar.numberDivisor === undefined ? value : value / grammar.numberDivisor;
		if (unit !== '%') throw new TypeError(`Unidade inesperada na cor: ${token}`);
		const [minimum, maximum] = grammar.range!;
		const sourceMinimum = minimum < 0 ? -1 : 0;
		return minimum + (maximum - minimum) * ((value * 0.01 - sourceMinimum) / (1 - sourceMinimum));
	}

	static #alpha(token: string): number {
		if (token.toLowerCase() === 'none') return 0;
		const isPercentage = token.endsWith('%');
		const value = ColorParseUtils.#number(isPercentage ? token.slice(0, -1) : token);
		return Math.max(0, Math.min(1, isPercentage ? value * 0.01 : value));
	}

	static #number(token: string): number {
		if (!COLOR_SYNTAX.NUMBER.test(token)) throw new TypeError(`Número inválido na cor: ${token}`);
		return Number(token);
	}
}

export { ColorParseUtils };
