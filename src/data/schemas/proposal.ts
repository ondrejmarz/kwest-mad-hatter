import type { DocumentData } from 'firebase/firestore';
import { z } from 'zod';

import type { LibraryProposal } from '../../domain/libraryProposal';
import type { Proposal } from '../../domain/proposal';

import { parseDoc, zLocalizedText, zPlayerId, zTimestampMillis } from './shared';

/**
 * A text a player writes in their own language (spec 5): any of the three may be the one filled, so
 * none is required, unlike an item's `cs`.
 */
const zWrittenText = z.object({
  cs: z.string().default(''),
  en: z.string().default(''),
  de: z.string().default(''),
});

const zForm = z.enum(['reward', 'punish_someone', 'punish_all']);

const proposalMeta = {
  id: z.string(),
  playerId: zPlayerId,
  playerName: z.string(),
  createdAt: zTimestampMillis,
  name: zWrittenText,
  description: zWrittenText,
  categories: z.array(zLocalizedText).readonly(),
};

/** A player's proposal for the group (spec 5), in one of their slots. */
export const proposalSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('task'),
    difficulty: z.number(),
    minPlayers: z.number(),
    maxPlayers: z.number(),
    ...proposalMeta,
  }),
  z.object({
    kind: z.literal('reward'),
    price: z.number(),
    form: zForm,
    minTargets: z.number(),
    maxTargets: z.number(),
    ...proposalMeta,
  }),
]);

export const parseProposal = (id: string, data: DocumentData): Proposal | null =>
  parseDoc(proposalSchema, 'proposal', id, data);

const zProposedBy = z.object({ playerId: zPlayerId, playerName: z.string() });

const libraryProposalMeta = {
  id: z.string(),
  turnusId: z.string(),
  turnusName: z.string(),
  itemId: z.string(),
  proposedByName: z.string().nullable(),
  proposedBy: zProposedBy.nullable(),
  status: z.enum(['pending', 'approved', 'rejected']),
  ownerNote: z.string().default(''),
  createdAt: zTimestampMillis,
};

const itemBase = {
  name: zLocalizedText,
  description: zLocalizedText,
  categories: z.array(zLocalizedText).readonly(),
};

/** An organizer's proposal for the library (spec 5): a snapshot of the group's item. */
export const libraryProposalSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('task'),
    item: z.object({
      ...itemBase,
      difficulty: z.number(),
      minPlayers: z.number(),
      maxPlayers: z.number(),
      coinReward: z.number(),
      manualCoins: z.boolean(),
    }),
    ...libraryProposalMeta,
  }),
  z.object({
    kind: z.literal('reward'),
    item: z.object({
      ...itemBase,
      price: z.number(),
      form: zForm,
      minTargets: z.number(),
      maxTargets: z.number(),
    }),
    ...libraryProposalMeta,
  }),
]);

export const parseLibraryProposal = (id: string, data: DocumentData): LibraryProposal | null =>
  parseDoc(libraryProposalSchema, 'library proposal', id, data);
