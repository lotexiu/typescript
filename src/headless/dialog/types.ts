import { TControlOptions } from '../control/types';
import { LayerStack } from '../layer/model';
import { TMaybeReactive } from '../types';

/** Why an overlay is being closed by the user. */
type TDismissReason = 'escape' | 'outside' | 'close';

/** Options of a `Dialog`. */
type TDialogOptions = TControlOptions<boolean> & {
	/** Blocks the rest of the page (`aria-modal`). Default `true` for `Dialog`, `false` for `Popover`. */
	readonly modal?: boolean;
	/** `'alertdialog'` for confirmations that interrupt the user. Default `'dialog'`. */
	readonly role?: 'dialog' | 'alertdialog';
	/**
	 * Name read by screen readers when no title is rendered: `parts.content()` gets `aria-label` instead of
	 * `aria-labelledby`. Leave it out when `parts.title()` is on an element. Static or reactive.
	 */
	readonly label?: TMaybeReactive<string>;
	/**
	 * Whether `parts.description()` is on an element, so the content can point to it with `aria-describedby`.
	 * Default `true` without `label`, `false` with it. Static or reactive.
	 */
	readonly described?: TMaybeReactive<boolean>;
	/** Default `true`. */
	readonly closeOnEscape?: boolean;
	/** Default `true` for non-modal overlays, `false` for modal dialogs. */
	readonly closeOnOutside?: boolean;
	/** Stack used to decide which overlay is on top. Default `LayerStack.shared`. */
	readonly layers?: LayerStack;
};

export type { TDismissReason, TDialogOptions };
