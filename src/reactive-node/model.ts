import { LocaleError } from "@ts/locale/error";
import { EFFECT_RUN_LIMIT, NODE_FLAGS, SIGNAL_LOCALES } from "./declarations";
import { ReactiveLink } from "./link/model";
import { TEqual } from "./types";
import { TListeners, TValueListener, TValueUnsubscribe } from "@ts/subscription/types";
import { ListenerUtils } from "@ts/subscription/utils";


const { DIRTY, MUST_RECOMPUTE, HAS_VALUE, COMPUTING, QUEUED, EFFECT, DISPOSED } = NODE_FLAGS;

let activeDependent: ReactiveNode<any> | null = null;
let writeCount = 0;
let computeCount = 0;
let batchDepth = 0;
let notifying = false;
let flushCount = 0;
const pendingNotifications: (ReactiveNode<any> | undefined)[] = [];
const dirtyMarkStack: (ReactiveLink | undefined)[] = [];

/**
 * @internal
 */
class ReactiveNode<T> {
	#value: T;
	readonly #compute: (() => T) | undefined;
	readonly #equal: TEqual<T>;
	#flags: number;

	#version = 0;
	#checkedAtWriteCount = -1;
	#notifiedVersion = -1;
	#computeId = 0;
	#linkedInComputeId = 0;
	#flushId = 0;
	#runsInFlush = 0;

	#dependencies: ReactiveLink | undefined = undefined;
	#dependenciesTail: ReactiveLink | undefined = undefined;
	#dependents: ReactiveLink | undefined = undefined;
	#dependentsTail: ReactiveLink | undefined = undefined;
	#listeners: TListeners<T> = undefined;

	private constructor(value: T, compute: (() => T) | undefined, equal: TEqual<T>) {
		this.#value = value;
		this.#compute = compute;
		this.#equal = equal;
		this.#flags = compute === undefined ? HAS_VALUE : MUST_RECOMPUTE;
	}

	static source<T>(value: T, equal: TEqual<T> = Object.is): ReactiveNode<T> {
		return new ReactiveNode(value, undefined, equal);
	}

	static computed<T>(compute: () => T, equal: TEqual<T> = Object.is): ReactiveNode<T> {
		return new ReactiveNode(undefined as T, compute, equal);
	}

	static effect(body: () => unknown): ReactiveNode<unknown> {
		const node = new ReactiveNode<unknown>(undefined, body, Object.is);
		node.#flags = EFFECT;
		node.#listeners = ListenerUtils.add(node.#listeners, () => undefined);
		try {
			ReactiveNode.batch(() => node.#execute());
		} catch (error) {
			node.stop();
			throw error;
		}
		return node;
	}

	read(): T {
		if (this.#compute !== undefined && this.#checkedAtWriteCount !== writeCount) this.#refresh();
		if (activeDependent !== null) ReactiveNode.#link(this);
		return this.#value;
	}

	readUntracked(): T {
		if (this.#compute !== undefined && this.#checkedAtWriteCount !== writeCount) this.#refresh();
		return this.#value;
	}

	/** Counter bumped on every real change (`set` with a new value, `notify()`, or a recompute that produced a different value). Never tracked. */
	version(): number {
		if (this.#compute !== undefined && this.#checkedAtWriteCount !== writeCount) this.#refresh();
		return this.#version;
	}

	#refresh(): void {
		if (this.#checkedAtWriteCount === writeCount) return;
		const flags = this.#flags;
		if (flags & COMPUTING) throw new LocaleError(SIGNAL_LOCALES, 'cycle');
		const upToDate = !(flags & (DIRTY | MUST_RECOMPUTE)) && this.#isObserved();
		if (!upToDate && (flags & MUST_RECOMPUTE || this.#dependenciesChanged())) this.#recompute();
		this.#flags &= ~DIRTY;
		this.#checkedAtWriteCount = writeCount;
	}

	#recompute(): void {
		const previousDependent = activeDependent;
		activeDependent = this;
		this.#dependenciesTail = undefined;
		this.#computeId = ++computeCount;
		this.#flags |= COMPUTING;
		let next: T;
		let unchanged = false;
		try {
			next = this.#compute!();
			activeDependent = null;
			unchanged = (this.#flags & HAS_VALUE) !== 0 && this.#equal(this.#value, next);
		} catch (error) {
			this.#flags &= ~COMPUTING;
			ReactiveNode.#invalidateAfterFailure(this);
			activeDependent = previousDependent;
			if (previousDependent !== null) ReactiveNode.#link(this);
			throw error;
		} finally {
			activeDependent = previousDependent;
		}
		this.#dropUnreadDependencies();
		this.#flags = (this.#flags & ~(COMPUTING | MUST_RECOMPUTE)) | HAS_VALUE;
		if (unchanged) return;
		this.#value = next;
		this.#version++;
	}

	static #invalidateAfterFailure(node: ReactiveNode<any>): void {
		node.#flags = (node.#flags & ~DIRTY) | MUST_RECOMPUTE;
		node.#checkedAtWriteCount = -1;
		for (let link = node.#dependents; link !== undefined; link = link.nextDependent) {
			const flags = link.dependent.#flags;
			if (flags & DIRTY || !(flags & MUST_RECOMPUTE)) ReactiveNode.#invalidateAfterFailure(link.dependent);
		}
	}

	#dependenciesChanged(): boolean {
		for (let link = this.#dependencies; link !== undefined; link = link.nextDependency) {
			const dependency = link.dependency;
			if (link.lastReadVersion !== dependency.#version) return true;
			if (dependency.#compute !== undefined) dependency.#refresh();
			if (link.lastReadVersion !== dependency.#version) return true;
		}
		return false;
	}

	static #link(dependency: ReactiveNode<any>): void {
		const dependent = activeDependent!;
		const computeId = dependent.#computeId;
		if (dependency.#linkedInComputeId === computeId) return;
		dependency.#linkedInComputeId = computeId;

		const tail = dependent.#dependenciesTail;
		const reusable = tail !== undefined ? tail.nextDependency : dependent.#dependencies;
		if (reusable !== undefined && reusable.dependency === dependency) {
			reusable.lastReadVersion = dependency.#version;
			dependent.#dependenciesTail = reusable;
			return;
		}

		const link = new ReactiveLink(dependency, dependent, dependency.#version, reusable);
		if (tail !== undefined) tail.nextDependency = link;
		else dependent.#dependencies = link;
		dependent.#dependenciesTail = link;
		if (dependent.#isObserved()) dependency.#addDependent(link);
	}

	#dropUnreadDependencies(): void {
		const tail = this.#dependenciesTail;
		let unread = tail !== undefined ? tail.nextDependency : this.#dependencies;
		if (unread === undefined) return;
		if (this.#isObserved()) {
			while (unread !== undefined) unread = ReactiveNode.#removeDependent(unread);
		}
		if (tail !== undefined) tail.nextDependency = undefined;
		else this.#dependencies = undefined;
	}

	#isObserved(): boolean {
		return this.#dependents !== undefined || this.#listeners !== undefined;
	}

	#addDependent(link: ReactiveLink): void {
		const wasObserved = this.#isObserved();
		const tail = this.#dependentsTail;
		link.prevDependent = tail;
		link.nextDependent = undefined;
		if (tail !== undefined) tail.nextDependent = link;
		else this.#dependents = link;
		this.#dependentsTail = link;
		if (!wasObserved) this.#watchDependencies();
	}

	#watchDependencies(): void {
		for (let link = this.#dependencies; link !== undefined; link = link.nextDependency) {
			link.dependency.#addDependent(link);
		}
	}

	#unwatchDependencies(): void {
		let link = this.#dependencies;
		while (link !== undefined) link = ReactiveNode.#removeDependent(link);
	}

	static #removeDependent(link: ReactiveLink): ReactiveLink | undefined {
		const dependency = link.dependency;
		const { prevDependent, nextDependent, nextDependency } = link;
		link.prevDependent = link.nextDependent = undefined;
		if (nextDependent !== undefined) nextDependent.prevDependent = prevDependent;
		else dependency.#dependentsTail = prevDependent;
		if (prevDependent !== undefined) prevDependent.nextDependent = nextDependent;
		else {
			dependency.#dependents = nextDependent;
			if (!dependency.#isObserved()) dependency.#unwatchDependencies();
		}
		return nextDependency;
	}

	write(next: T): boolean {
		if (activeDependent !== null) ReactiveNode.#assertWritable();
		if (this.#equal(this.#value, next)) return false;
		this.#value = next;
		this.#changed();
		return true;
	}

	notify(): void {
		if (activeDependent !== null) ReactiveNode.#assertWritable();
		this.#changed();
	}

	static #assertWritable(): void {
		if (!(activeDependent!.#flags & EFFECT)) throw new LocaleError(SIGNAL_LOCALES, 'writeInComputed');
	}

	#changed(): void {
		this.#version++;
		writeCount++;
		if (this.#listeners !== undefined) this.#queueNotification();
		ReactiveNode.#markDependentsDirty(this);
		ReactiveNode.#runNotifications();
	}

	static #markDependentsDirty(source: ReactiveNode<any>): void {
		const stack = dirtyMarkStack;
		let top = 0;
		let link = source.#dependents;
		for (;;) {
			while (link !== undefined) {
				const dependent = link.dependent;
				if (!(dependent.#flags & DIRTY)) {
					dependent.#flags |= DIRTY;
					if (dependent.#listeners !== undefined) dependent.#queueNotification();
					if (dependent.#dependents !== undefined) {
						stack[top++] = link.nextDependent;
						link = dependent.#dependents;
						continue;
					}
				}
				link = link.nextDependent;
			}
			if (top === 0) return;
			link = stack[--top];
			stack[top] = undefined;
		}
	}

	#queueNotification(): void {
		if (this.#flags & QUEUED) return;
		this.#flags |= QUEUED;
		pendingNotifications.push(this);
	}

	static #runNotifications(): void {
		if (batchDepth > 0 || notifying) return;
		notifying = true;
		flushCount++;
		const errors: unknown[] = [];
		try {
			for (let index = 0; index < pendingNotifications.length; index++) {
				const node = pendingNotifications[index]!;
				pendingNotifications[index] = undefined;
				node.#flags &= ~QUEUED;
				try {
					node.#notifyListeners(errors);
				} catch (error) {
					errors.push(error);
				}
			}
		} finally {
			pendingNotifications.length = 0;
			notifying = false;
		}
		ListenerUtils.throwAll(errors);
	}

	#notifyListeners(errors: unknown[]): void {
		if (this.#listeners === undefined) return;
		if (this.#flags & EFFECT) return this.#rerun();
		if (this.#compute !== undefined) {
			this.#refresh();
			if (this.#version === this.#notifiedVersion) return;
			this.#notifiedVersion = this.#version;
		}
		ListenerUtils.call(this.#listeners, this.#value, errors);
	}

	#rerun(): void {
		this.#flags &= ~DIRTY;
		if (!(this.#flags & MUST_RECOMPUTE) && !this.#dependenciesChanged()) return;
		if (this.#flushId !== flushCount) {
			this.#flushId = flushCount;
			this.#runsInFlush = 0;
		}
		if (++this.#runsInFlush > EFFECT_RUN_LIMIT) throw new LocaleError(SIGNAL_LOCALES, 'effectLoop');
		this.#execute();
	}

	#execute(): void {
		this.#runCleanup();
		if (this.#flags & DISPOSED) return;
		const previousDependent = activeDependent;
		activeDependent = this;
		this.#dependenciesTail = undefined;
		this.#computeId = ++computeCount;
		this.#flags |= COMPUTING | MUST_RECOMPUTE;
		try {
			this.#value = this.#compute!();
			this.#flags &= ~MUST_RECOMPUTE;
		} finally {
			activeDependent = previousDependent;
			this.#flags &= ~COMPUTING;
			if (this.#flags & DISPOSED) this.#release();
		}
		if (!(this.#flags & DISPOSED)) this.#dropUnreadDependencies();
	}

	#runCleanup(): void {
		const cleanup: unknown = this.#value;
		this.#value = undefined as T;
		if (typeof cleanup === 'function') ReactiveNode.untracked(cleanup as () => void);
	}

	#release(): void {
		this.#dependencies = this.#dependenciesTail = undefined;
		this.#runCleanup();
	}

	stop(): void {
		if (this.#flags & DISPOSED) return;
		this.#flags |= DISPOSED;
		this.#listeners = undefined;
		this.#unwatchDependencies();
		if (!(this.#flags & COMPUTING)) this.#release();
	}

	subscribe(listener: TValueListener<T>): TValueUnsubscribe {
		const wasObserved = this.#isObserved();
		if (this.#compute !== undefined && this.#listeners === undefined) {
			this.#refresh();
			this.#notifiedVersion = this.#version;
		}
		this.#listeners = ListenerUtils.add(this.#listeners, listener);
		if (!wasObserved) this.#watchDependencies();
		let subscribed = true;
		return () => {
			if (!subscribed) return;
			subscribed = false;
			this.#unsubscribe(listener);
		};
	}

	#unsubscribe(listener: TValueListener<T>): void {
		this.#listeners = ListenerUtils.remove(this.#listeners, listener);
		if (!this.#isObserved()) this.#unwatchDependencies();
	}

	dispose(): void {
		const wasObserved = this.#isObserved();
		this.#listeners = undefined;
		if (this.#dependents !== undefined) return;
		if (wasObserved) this.#unwatchDependencies();
		this.#dependencies = this.#dependenciesTail = undefined;
		if (this.#compute !== undefined) this.#flags |= MUST_RECOMPUTE;
		this.#checkedAtWriteCount = -1;
	}

	static untracked<R>(fn: () => R): R {
		const previousDependent = activeDependent;
		activeDependent = null;
		try {
			return fn();
		} finally {
			activeDependent = previousDependent;
		}
	}

	static batch<R>(fn: () => R): R {
		batchDepth++;
		try {
			return fn();
		} finally {
			batchDepth--;
			ReactiveNode.#runNotifications();
		}
	}
}

export { ReactiveNode };
