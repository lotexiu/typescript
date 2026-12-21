import { RegexUtils } from '@tsn/regex/utils';
import { computed } from '@tsr-node/computed/model';
import { signal } from '@tsr-node/signal/model';
import { MaskCompiledPattern } from '../compiled-pattern/model';
import { defaultRules } from '../declarations';
import { TMaskRuleToken, TMaskStaticToken, TMaskToken } from '../token/model';
import { TMaskPad, TMaskRule } from '../types';
import type { TEngineOptions } from './types';
import { MaskEngineUtils } from './utils';

/**
 * Motor de máscaras de caracteres, **por instância**: cada uma tem as próprias regras (as padrão + as que somar),
 * cache de padrões compilados e reatividade. A `Mask` estática usa uma instância padrão.
 */
class MaskEngine {
	readonly #rules = signal<Map<string, TMaskRule>>(new Map());
	/** Regras de caractere registradas (reativo). */
	readonly rules = computed(() => [...this.#rules().values()]);
	/** Letras das regras registradas (reativo). */
	readonly ruleKeys = computed(() => [...this.#rules().keys()]);
	/** Regex que reconhece qualquer letra de regra num padrão (reativo). */
	readonly ruleMatcher = computed(() => {
		const keys = this.ruleKeys().map((key) => RegexUtils.escapeReservedKeys(key));
		return new RegExp(`(${keys.join('|')})(?:\\{(\\d+)(?:,(\\d*))?}|(\\*)|(\\?))?`, 'g');
	});

	readonly #cache = new Map<string, MaskCompiledPattern>();
	readonly #patternCache = new Map<string, MaskCompiledPattern[]>();
	readonly #reversedCache = new Map<MaskCompiledPattern, MaskCompiledPattern>();

	constructor(extra: Readonly<Record<string, TMaskRule>> = {}, base?: MaskEngine) {
		const rules = this.#rules();
		for (const [key, rule] of base ? base.#rules() : defaultRules()) rules.set(key, rule);
		for (const [key, rule] of Object.entries(extra)) rules.set(key, rule);
		this.#rules.notify();
		this.#rules.subscribe(() => {
			this.#cache.clear();
			this.#patternCache.clear();
			this.#reversedCache.clear();
		});
	}

	/** Volta às regras padrão. */
	resetRulesToDefault() {
		const rules = this.#rules();
		rules.clear();
		for (const [key, rule] of defaultRules()) rules.set(key, rule);
		this.#rules.notify();
	}

	/** Remove todas as regras. */
	clearRules() {
		this.#rules().clear();
		this.#rules.notify();
	}

	/** Registra ou troca uma regra; o cache de padrões é limpo. */
	setRule(key: string, rule: TMaskRule) {
		this.#rules().set(key, rule);
		this.#rules.notify();
	}

	#compile(mask: string): MaskCompiledPattern[] {
		const wholeCached = this.#patternCache.get(mask);
		if (wholeCached) return wholeCached;

		const compiledPatterns: MaskCompiledPattern[] = [];
		for (const pattern of mask.split('||')) {
			const cached = this.#cache.get(pattern);
			if (cached) {
				compiledPatterns.push(cached);
				continue;
			}
			const compiled = this.#compileOne(pattern);
			this.#cache.set(pattern, compiled);
			compiledPatterns.push(compiled);
		}
		this.#patternCache.set(mask, compiledPatterns);
		return compiledPatterns;
	}

	#compileOne(pattern: string): MaskCompiledPattern {
		let maskPos = 0;
		const tokens: TMaskToken[] = [];
		const ruleTokens: TMaskRuleToken[] = [];
		const staticTokens: TMaskStaticToken[] = [];
		const flags = new Set<string>();
		let pendingLiteral = '';
		const flushLiteral = () => {
			if (pendingLiteral === '') return;
			const token = new TMaskStaticToken(pendingLiteral);
			tokens.push(token);
			staticTokens.push(token);
			pendingLiteral = '';
		};

		for (const [segment, escaped] of MaskEngine.#splitEscapes(pattern)) {
			if (escaped) {
				pendingLiteral += segment;
				continue;
			}
			maskPos = 0;
			for (const match of segment.matchAll(this.ruleMatcher())) {
				const [, key, min = 1, max, star, question] = match;
				const rule = this.#rules().get(key)!;
				pendingLiteral += segment.slice(maskPos, match.index);
				flushLiteral();
				maskPos = match.index + match[0].length;

				const lower = question ? 0 : star ? 0 : Number(min);
				const upper = question ? 1 : star ? Infinity : max === undefined ? Number(min) : max === '' ? Infinity : Number(max);
				const ruleToken = new TMaskRuleToken(rule.match.join('|'), lower, upper, rule.flags);
				tokens.push(ruleToken);
				ruleTokens.push(ruleToken);
				for (const flag of rule.flags ?? '') flags.add(flag);
			}
			pendingLiteral += segment.slice(maskPos);
		}
		flushLiteral();
		return new MaskCompiledPattern(pattern, tokens, ruleTokens, staticTokens, [...flags].join(''));
	}

	static #splitEscapes(pattern: string): Array<[string, boolean]> {
		const segments: Array<[string, boolean]> = [];
		let plain = '';
		for (let index = 0; index < pattern.length; index++) {
			if (pattern[index] !== '\\') {
				plain += pattern[index];
				continue;
			}
			if (plain !== '') segments.push([plain, false]);
			plain = '';
			segments.push([index + 1 < pattern.length ? pattern[++index] : '\\', true]);
		}
		if (plain !== '') segments.push([plain, false]);
		return segments;
	}

	/** O mesmo padrão lido da direita para a esquerda: preencher "de trás" = preencher o padrão invertido. */
	#reverse(pattern: MaskCompiledPattern): MaskCompiledPattern {
		let reversed = this.#reversedCache.get(pattern);
		if (!reversed) {
			const tokens = [...pattern.tokens].reverse().map((token) => (token instanceof TMaskStaticToken ? new TMaskStaticToken(MaskEngineUtils.reverse(token.value)) : token));
			const ruleTokens = [...pattern.ruleTokens].reverse();
			reversed = new MaskCompiledPattern(`${pattern.source}\u0000reversed`, tokens, ruleTokens, tokens.filter((token) => token instanceof TMaskStaticToken), pattern.flags);
			this.#reversedCache.set(pattern, reversed);
		}
		return reversed;
	}

	#patterns(mask: string, reversed: boolean | undefined): MaskCompiledPattern[] {
		const patterns = this.#compile(mask);
		return reversed ? patterns.map((pattern) => this.#reverse(pattern)) : patterns;
	}

	static readonly #literalCodePoints = new WeakMap<TMaskStaticToken, string[]>();

	static #leadingLiteralLength(pattern: MaskCompiledPattern, chars: string | string[]): number {
		const first = pattern.tokens[0];
		if (!(first instanceof TMaskStaticToken) || first.value === '') return 0;
		let literal = MaskEngine.#literalCodePoints.get(first);
		if (literal === undefined) {
			literal = [...first.value];
			MaskEngine.#literalCodePoints.set(first, literal);
		}
		if (chars[0] !== literal[0]) return 0;
		let literalIndex = 0;
		let length = 0;
		while (length < chars.length) {
			const found = literal.indexOf(chars[length], literalIndex);
			if (found === -1) break;
			literalIndex = found + 1;
			length += 1;
		}
		return length;
	}

	/** Extrai os caracteres que as regras aceitam (na ordem em que as regras os consomem). */
	#extract(patterns: MaskCompiledPattern[], value: string): string {
		let best = '';
		const chars = RegexUtils.hasAstralChar(value) ? [...value] : value;
		for (const pattern of patterns) {
			const ruleTokens = pattern.ruleTokens;
			if (!ruleTokens.length) continue;
			let ruleIndex = 0;
			let count = 0;
			let raw = '';
			for (let i = MaskEngine.#leadingLiteralLength(pattern, chars); i < chars.length && ruleIndex < ruleTokens.length; i++) {
				const char = chars[i];
				if (!ruleTokens[ruleIndex].match().test(char)) continue;
				raw += char;
				if (++count >= ruleTokens[ruleIndex].max) {
					ruleIndex++;
					count = 0;
				}
			}
			if (raw.length > best.length) best = raw;
		}
		return best;
	}

	/** Distribui `raw` pelos tokens, intercalando os literais. Para no primeiro token sem caractere. */
	#fill(patterns: MaskCompiledPattern[], raw: string): string {
		const rawChars = RegexUtils.hasAstralChar(raw) ? [...raw] : null;
		let best = '';
		let bestComplete = false;
		for (const pattern of patterns) {
			let formatted = '';
			let pendingLiteral = '';
			let index = 0;
			let truncated = false;
			for (const token of pattern.tokens) {
				if (token instanceof TMaskStaticToken) {
					pendingLiteral += token.value;
					continue;
				}
				if (index >= (rawChars ?? raw).length) {
					truncated = true;
					break;
				}
				const taken = (rawChars ?? raw).slice(index, index + token.max);
				formatted += pendingLiteral + (typeof taken === 'string' ? taken : (taken as string[]).join(''));
				pendingLiteral = '';
				index += taken.length;
			}
			if (!truncated) formatted += pendingLiteral;
			const complete = !truncated && index >= (rawChars ?? raw).length;
			if (complete !== bestComplete ? complete : formatted.length > best.length) {
				best = formatted;
				bestComplete = complete;
			}
		}
		return best;
	}

	/**
	 * Formata `value` com o padrão (`reversed` preenche da direita para a esquerda; `pad` completa com um caractere).
	 */
	apply(value: string, mask: string, options: TEngineOptions = {}): string {
		const { reversed, pad } = options;
		const patterns = this.#patterns(mask, reversed);
		let raw = this.#extract(patterns, reversed ? MaskEngineUtils.reverse(value) : value);
		if (reversed) raw = MaskEngineUtils.reverse(raw); // volta à ordem de leitura para o preenchimento
		raw = MaskEngine.pad(raw, pad, reversed);
		return reversed ? MaskEngineUtils.reverse(this.#fill(patterns, MaskEngineUtils.reverse(raw))) : this.#fill(patterns, raw);
	}

	/** Tira os literais, deixando só o que foi digitado. */
	unapply(value: string, mask: string, options: TEngineOptions = {}): string {
		const patterns = this.#patterns(mask, options.reversed);
		const raw = this.#extract(patterns, options.reversed ? MaskEngineUtils.reverse(value) : value);
		return options.reversed ? MaskEngineUtils.reverse(raw) : raw;
	}

	/** Se o texto está completo e na forma exata do padrão. */
	valid(value: string, mask: string): boolean {
		return this.#compile(mask).some((pattern) => pattern.validWithMask().test(value));
	}

	/** Se o texto sem os literais caberia completo no padrão. */
	validWithoutMask(value: string, mask: string): boolean {
		return this.#compile(mask).some((pattern) => pattern.validWithoutMask().test(value));
	}

	/** Completa `raw` com `pad.char` até `pad.length`, do lado de `pad.side` (início quando `reversed`). */
	static pad(raw: string, pad: TMaskPad | undefined, reversed: boolean | undefined): string {
		if (!pad || raw === '') return raw;
		const side = pad.side ?? (reversed ? 'start' : 'end');
		return side === 'start' ? raw.padStart(pad.length, pad.char) : raw.padEnd(pad.length, pad.char);
	}
}

export { MaskEngine };
