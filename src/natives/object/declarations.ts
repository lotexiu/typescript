/** Key under which composables keep their private state (`instance[INTERNAL]`). */
const INTERNAL = Symbol('internal');

/** @internal */
const UNSAFE_PATH_KEYS: ReadonlySet<string> = new Set(['__proto__', 'prototype']);

export { INTERNAL, UNSAFE_PATH_KEYS };
