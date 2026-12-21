/**
 * @internal
 */
const NUMBER_FIELD_DEFAULTS = {
	KEY_STEP: 1,
	STEPS_PER_LARGE_STEP: 10,
	WHEEL: 'focused',
} as const;

/**
 * @internal
 */
const TYPED_NUMBER_PATTERN = new RegExp('^[+-]?(\\d+\\.?\\d*|\\.\\d+)(e[+-]?\\d+)?$', 'i');

export { NUMBER_FIELD_DEFAULTS, TYPED_NUMBER_PATTERN };
