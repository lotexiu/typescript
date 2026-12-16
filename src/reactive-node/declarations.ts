import { TLocaleMap } from '@ts/locale/types';

/**
 * @internal
 */
const NODE = Symbol('node');

/**
 * @internal
 */
const NODE_FLAGS = {
	DIRTY: 1,
	MUST_RECOMPUTE: 2,
	HAS_VALUE: 4,
	COMPUTING: 8,
	QUEUED: 16,
	EFFECT: 32,
	DISPOSED: 64,
} as const;

/**
 * @internal
 */
const EFFECT_RUN_LIMIT = 100;

/** Messages of the errors thrown by the reactive core. */
const SIGNAL_LOCALES = {
	'en-US': {
		cycle: 'Cycle detected: a computed read itself while computing.',
		writeInComputed:
			'Writing to a signal while a computed is computing is not allowed — computed values must not have side effects. Use subscribe() for side effects.',
		effectLoop: 'Effect loop: an effect ran more than 100 times in one update because it keeps changing what it reads.',
	},
	'pt-BR': {
		cycle: 'Ciclo detectado: um computed leu a si mesmo durante o cálculo.',
		writeInComputed:
			'Escrever num signal durante o cálculo de um computed não é permitido — computed não deve ter efeito colateral. Use subscribe() para efeitos colaterais.',
		effectLoop: 'Laço de effect: um effect rodou mais de 100 vezes numa só atualização porque continua alterando o que ele lê.',
	},
} as const satisfies TLocaleMap;

export { NODE, NODE_FLAGS, EFFECT_RUN_LIMIT, SIGNAL_LOCALES };
