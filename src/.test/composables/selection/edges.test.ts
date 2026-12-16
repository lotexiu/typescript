import { describe, it, expect, vi } from 'vitest';
import { selection } from '@ts/composables/selection/model';

describe('selection', () => {
	it('só notifica quando algo muda', () => {
		const chosen = selection([1]);
		const listener = vi.fn();
		chosen.subscribe(listener);
		chosen.select(1);
		chosen.deselect(9);
		chosen.set([1, 1]);
		expect(listener).not.toHaveBeenCalled();
		chosen.set([1, 2]);
		chosen.clear();
		chosen.clear();
		expect(listener).toHaveBeenCalledTimes(2);
	});
});
