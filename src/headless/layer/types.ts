import { TReactive } from '@tsr-node/types';

/** @internal A layer, the open state it follows (when it follows one) and whether it was created open and still waits to be drawn. */
type TLayerEntry = { readonly id: string; readonly open: TReactive<boolean> | undefined; readonly waiting: boolean };

export type { TLayerEntry };
