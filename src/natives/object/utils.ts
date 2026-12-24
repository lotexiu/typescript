import { TAs, TNullable } from '@ts/types';
import { UNSAFE_PATH_KEYS } from './declarations';
import { TDiff, TPath, TPathValue, TRecord } from './types';

/**
 * Reading, writing and comparing plain objects, without touching `Object.prototype` (the `globals` entry offers the same as methods).
 * @example
 * ObjectUtils.valueFromPath({ user: { city: 'Recife' } }, 'user.city') // 'Recife'
 * ObjectUtils.diff({ age: 30 }, { age: 31 }) // { age: ['CHANGED', 30, 31] }
 */
class ObjectUtils {
	/** Value at a dot-separated `path`; the object itself without a path, `undefined` when some step of the path does not exist. */
	static valueFromPath<const T, const P extends TPath<T> | undefined>(
		obj: T,
		path?: P
	): T | TPathValue<T, P> {
		if (!path) return obj;
		return String(path)
			.split('.')
			.reduce((acc: any, key: string): any => {
				return acc?.[key];
			}, obj);
	}

	/**
	 * Writes `value` at a dot-separated `path` and returns it. The steps before the last one must exist.
	 * @throws `RangeError` when the path goes through `__proto__` or `prototype`, so a path that came from outside cannot change other objects.
	 */
	static setValueFromPath<
		const T,
		const Path extends TPath<T>,
		const Value extends TPathValue<T, Path>,
	>(obj: T, path: Path, value: Value): Value {
		const keys: string[] = String(path).split('.');
		if (keys.some((key: string): boolean => UNSAFE_PATH_KEYS.has(key))) throw new RangeError(`Unsafe path: ${String(path)}`);
		keys.reduce((acc: any, key: string, idx: number): any => {
			if (idx === keys.length - 1) {
				acc[key] = value;
			}
			return acc[key];
		}, obj);
		return value;
	}

	/** Copies `updates` into `obj` and returns the same object, typed with the changes. */
	static update<T extends object, U extends Partial<T>>(obj: T, updates: U): TAs<T, U> {
		return Object.assign(obj, updates) as TAs<T, U>;
	}

	/** Whether `value` is `null` or `undefined`. */
	static isNullOrUndefined<T>(value: TNullable<T>): value is TNullable {
		return value === null || value === undefined;
	}

	/** Whether `value` is an object (arrays included), not `null` and not a function. */
	static isObject(value: any): value is Object {
		return typeof value === 'object' && value !== null;
	}

	/** `JSON.stringify` that leaves out objects already written instead of throwing on circular references; `compact: false` indents. */
	static json(obj: any, compact: boolean = true): string {
		const seen = new Set();
		return JSON.stringify(
			obj,
			(_, value) => {
				if (!ObjectUtils.isObject(value)) return value;
				if (seen.has(value)) return undefined;
				seen.add(value);
				return value;
			},
			compact ? undefined : 2
		);
	}

	/** Whether `value` is `null`, `undefined` or one of `nullValues`. */
	static isNull<T>(value: TNullable<T>, nullValues: any[] = []): value is TNullable {
		if (value === null || value === undefined) return true;
		if (nullValues.length === 0) return false;
		for (const candidate of nullValues) {
			if (candidate === value) return true;
		}
		return false;
	}

	/**
	 * What changed from `left` to `right`, key by key and in depth: `['ADDED', value]`, `['REMOVED', value]` or `['CHANGED', before, after]`.
	 * Keys that did not change are left out, so an empty object means "equal". Dates are compared by time; other objects without own keys
	 * (`Map`, `Set`…) by reference.
	 */
	static diff<const A extends TRecord, const B extends TRecord>(
		left: A,
		right: B
	): TDiff<A, B> {
		const result: any = {};
		const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
		for (const key of keys) {
			const aVal: any = left[key];
			const bVal: any = right[key];
			if (!(key in right)) {
				result[key] = ['REMOVED', aVal];
				continue;
			}
			if (!(key in left)) {
				result[key] = ['ADDED', bVal];
				continue;
			}
			if (aVal === bVal) continue;
			if (isObject(aVal) && isObject(bVal)) {
				if (ObjectUtils.#comparesByValue(aVal, bVal)) {
					if (aVal.valueOf() !== bVal.valueOf()) result[key] = ['CHANGED', aVal, bVal];
					continue;
				}
				const inner = ObjectUtils.diff(aVal, bVal);
				if (Object.keys(inner).length > 0) result[key] = inner;
				continue;
			}
			result[key] = ['CHANGED', aVal, bVal];
		}
		return result;
	}

	static #comparesByValue(left: Object, right: Object): boolean {
		if (Object.keys(left).length + Object.keys(right).length > 0) return false;
		const sameKind = Object.getPrototypeOf(left) === Object.getPrototypeOf(right);
		const isPlain = Array.isArray(left) || [Object.prototype, null].includes(Object.getPrototypeOf(left));
		return !(sameKind && isPlain);
	}
}

/** Shortcuts for the `ObjectUtils` methods of the same name. */
const { isNull, isNullOrUndefined, json, isObject } = ObjectUtils;

export { ObjectUtils, isNull, isNullOrUndefined, json, isObject };
