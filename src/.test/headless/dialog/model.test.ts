import { describe, it, expect } from 'vitest';
import { Dialog } from '@ts/headless/dialog/model';
import { Popover } from '@ts/headless/popover/model';
import { Menu } from '@ts/headless/menu/model';
import { LayerStack } from '@ts/headless/layer/model';
import { computed } from '@tsr-node/computed/model';
import { signal } from '@tsr-node/signal/model';

function keyEvent(key: string) {
	const event = {
		key,
		defaultPrevented: false,
		preventDefault() {
			event.defaultPrevented = true;
		},
	};
	return event;
}

describe('LayerStack', () => {
	it('keeps the open order and follows a reactive open state', () => {
		const layers = new LayerStack();
		const open = signal(false);
		const stop = layers.track('menu', open);
		layers.push('dialog');
		open.set(true);
		expect(layers.layers()).toEqual(['dialog', 'menu']);
		expect(layers.isTop('menu')).toBe(true);
		stop();
		expect(layers.top()).toBe('dialog');
	});

	it('ignores an overlay created open that nobody draws', () => {
		const layers = new LayerStack();
		const shown = new Dialog({ value: true, layers });
		new Dialog({ value: true, layers });
		shown.parts.content();
		expect(layers.layers()).toEqual([shown.id]);
		expect(shown.dismiss('escape')).toBe(true);
		expect(layers.top()).toBeUndefined();
	});

	it('places an overlay created open when its content is drawn, even inside a computed', () => {
		const layers = new LayerStack();
		const below = new Dialog({ layers });
		below.show();
		const above = new Dialog({ value: true, layers });
		const content = computed(() => above.parts.content());
		expect(content()['data-top']).toBe('');
		expect(layers.layers()).toEqual([below.id, above.id]);
		expect(below.isTop()).toBe(false);
		above.hide();
		expect(below.isTop()).toBe(true);
	});

	it('treats controls that share the open state as one layer', () => {
		const layers = new LayerStack();
		const open = signal(false);
		const shown = new Dialog({ value: open, layers });
		new Dialog({ value: open, layers });
		open.set(true);
		expect(shown.dismiss('escape')).toBe(true);
		expect(open()).toBe(false);
		expect(layers.layers()).toEqual([]);
	});

	it('forgets an overlay created open that closes before being drawn', () => {
		const layers = new LayerStack();
		const dialog = new Dialog({ value: true, layers });
		dialog.hide();
		dialog.parts.content();
		expect(layers.layers()).toEqual([]);
		expect(layers.isTop(dialog.id)).toBe(false);
	});
});

describe('Dialog', () => {
	it('links trigger, content, title and description', () => {
		const dialog = new Dialog({ id: 'confirm', role: 'alertdialog', layers: new LayerStack() });
		expect(dialog.parts.trigger()).toMatchObject({ 'aria-haspopup': 'dialog', 'aria-controls': 'confirm-content', 'aria-expanded': 'false' });
		dialog.show();
		expect(dialog.parts.content()).toMatchObject({
			role: 'alertdialog',
			'aria-modal': 'true',
			'aria-labelledby': 'confirm-title',
			'aria-describedby': 'confirm-description',
			'data-state': 'open',
			'data-top': '',
		});
		expect(dialog.parts.title().id).toBe('confirm-title');
	});

	it('is named by the label when no title is rendered', () => {
		const label = signal('Settings');
		const dialog = new Dialog({ id: 'settings', label, layers: new LayerStack() });
		expect(dialog.parts.content()).toMatchObject({ 'aria-label': 'Settings', 'aria-labelledby': undefined, 'aria-describedby': undefined });
		label.set('Preferences');
		expect(dialog.parts.content()['aria-label']).toBe('Preferences');
	});

	it('points to the description only when told that one is rendered', () => {
		const described = signal(false);
		const dialog = new Dialog({ id: 'settings', described, layers: new LayerStack() });
		expect(dialog.parts.content()).toMatchObject({ 'aria-label': undefined, 'aria-labelledby': 'settings-title', 'aria-describedby': undefined });
		described.set(true);
		expect(dialog.parts.content()['aria-describedby']).toBe('settings-description');
		expect(new Dialog({ id: 'both', label: 'Both', described: true }).parts.content()['aria-describedby']).toBe('both-description');
	});

	it('closes on Escape, but not on a click outside while modal', () => {
		const dialog = new Dialog({ value: true, layers: new LayerStack() });
		expect(dialog.interactOutside()).toBe(false);
		expect(dialog.keydown(keyEvent('Escape'))).toBe(true);
		expect(dialog.value()).toBe(false);
		expect(dialog.lastDismiss()).toBe('escape');
	});

	it('only lets the topmost overlay react, so Escape in a menu does not close the dialog around it', () => {
		const layers = new LayerStack();
		const dialog = new Dialog({ value: true, layers });
		const menu = new Menu({ items: ['copy', 'paste'], layers });
		menu.show();
		expect(dialog.isTop()).toBe(false);
		const escape = keyEvent('Escape');
		menu.keydown(escape);
		dialog.keydown(escape);
		expect(menu.value()).toBe(false);
		expect(dialog.value()).toBe(true);
		expect(dialog.keydown(keyEvent('Escape'))).toBe(true);
		expect(dialog.value()).toBe(false);
	});

	it('respects closeOnEscape and leaves the stack when disposed', () => {
		const layers = new LayerStack();
		const dialog = new Dialog({ value: true, closeOnEscape: false, layers });
		expect(dialog.dismiss('escape')).toBe(false);
		dialog.dispose();
		expect(layers.layers()).toEqual([]);
	});
});

describe('Popover', () => {
	it('closes on a click outside and keeps the computed position', () => {
		const popover = new Popover({ placement: 'bottom-start', offset: 4, layers: new LayerStack() });
		popover.show();
		const result = popover.place({ x: 10, y: 10, width: 80, height: 30 }, { width: 120, height: 60 }, { x: 0, y: 0, width: 500, height: 500 });
		expect(result).toMatchObject({ x: 10, y: 44, side: 'bottom' });
		expect(popover.parts.content()).toMatchObject({ 'aria-modal': undefined, 'data-side': 'bottom', 'data-placement': 'bottom-start' });
		expect(popover.parts.trigger()['aria-haspopup']).toBe(popover.parts.content().role);
		expect(popover.interactOutside()).toBe(true);
		expect(popover.value()).toBe(false);
	});
});
