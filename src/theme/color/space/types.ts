import type { TColorChannels, TColorSpaceId } from '../types';

/** @internal */
type TChannelRange = readonly [number, number];

/** @internal */
type TColorSpaceDefinition = {
	readonly base?: TColorSpaceId;
	readonly toBase?: (channels: TColorChannels) => TColorChannels;
	readonly fromBase?: (channels: TColorChannels) => TColorChannels;
	readonly gamutSpace?: TColorSpaceId;
	readonly ranges?: readonly (TChannelRange | undefined)[];
	readonly hueIndex?: number;
	readonly cssFunction: string;
	readonly cssIdentifier?: string;
	readonly percentageScales?: readonly (number | undefined)[];
};

export type { TChannelRange, TColorSpaceDefinition };
