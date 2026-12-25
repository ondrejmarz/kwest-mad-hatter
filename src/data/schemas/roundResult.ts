import type { DocumentData } from 'firebase/firestore';
import { z } from 'zod';

import { parseDoc, zDay, zLocalizedText, zPlayerId, zTimestampMillis } from './shared';

/**
 * A player's account of one evaluated round (spec 6), stored by day evaluation under
 * `players/{pid}/roundResults/{day}`. A superset of the pure `RoundResult` by its server-stamped
 * `createdAt`. Written only by the admin-run evaluation; rules expose it to the character's owner and
 * admins only, public profiles or not, since it holds the player's secret reservation and bids.
 */
const zNames = z.array(z.string()).readonly();
const zRankReason = z.enum(['poorer', 'earlier', 'order']);

const taskResultSchema = z.object({
  outcome: z.enum(['completed', 'failed', 'no_task']),
  taskName: zLocalizedText.nullable(),
  partnerNames: zNames,
  delta: z.number(),
  nominal: z.number(),
});

const reservationResultSchema = z.discriminatedUnion('outcome', [
  z.object({
    outcome: z.literal('won'),
    taskName: zLocalizedText,
    partnerNames: zNames,
    rivals: z.number(),
  }),
  z.object({
    outcome: z.literal('lost'),
    taskName: zLocalizedText,
    partnerNames: zNames,
    winnerNames: zNames,
    winnerBalance: z.number(),
    balance: z.number(),
    rankReason: zRankReason,
  }),
  z.object({
    outcome: z.literal('pairUnanswered'),
    taskName: zLocalizedText,
    partnerNames: zNames,
  }),
  z.object({
    outcome: z.literal('pairDeclined'),
    taskName: zLocalizedText,
    partnerNames: zNames,
  }),
  z.object({
    outcome: z.literal('partnerGone'),
    taskName: zLocalizedText,
  }),
  z.object({
    outcome: z.literal('taskGone'),
    taskName: zLocalizedText,
    partnerNames: zNames,
  }),
  z.object({
    outcome: z.literal('groupTooSmall'),
    taskName: zLocalizedText,
    count: z.number(),
    min: z.number(),
  }),
  z.object({
    outcome: z.literal('groupFull'),
    taskName: zLocalizedText,
    max: z.number(),
    balance: z.number(),
    rankReason: zRankReason,
  }),
]);

const bidResultSchema = z.discriminatedUnion('outcome', [
  z.object({
    outcome: z.literal('won'),
    rewardName: zLocalizedText,
    description: zLocalizedText,
    form: z.enum(['reward', 'punish_someone', 'punish_all']),
    amount: z.number(),
    targetNames: zNames,
    droppedTargetNames: zNames,
  }),
  z.object({
    outcome: z.literal('outbid'),
    rewardName: zLocalizedText,
    amount: z.number(),
    winnerName: z.string(),
    winningAmount: z.number(),
  }),
  z.object({
    outcome: z.literal('unaffordable'),
    rewardName: zLocalizedText,
    amount: z.number(),
    balance: z.number(),
    winnerName: z.string().nullable(),
    winningAmount: z.number().nullable(),
  }),
  z.object({
    outcome: z.literal('limit'),
    rewardName: zLocalizedText,
    amount: z.number(),
    limit: z.number(),
    winnerName: z.string().nullable(),
    winningAmount: z.number().nullable(),
  }),
]);

export const roundResultSchema = z.object({
  playerId: zPlayerId,
  day: zDay,
  coinsBefore: z.number(),
  coinsAfterSettlement: z.number(),
  coinsAfter: z.number(),
  task: taskResultSchema,
  reservation: reservationResultSchema.nullable(),
  lapsedInvites: z.array(z.object({ fromName: z.string(), taskName: zLocalizedText })).readonly(),
  bids: z.array(bidResultSchema).readonly(),
  targetedBy: z
    .array(
      z.object({
        form: z.enum(['punish_someone', 'punish_all']),
        rewardName: zLocalizedText,
        description: zLocalizedText,
        buyerName: z.string(),
      }),
    )
    .readonly(),
  createdAt: zTimestampMillis,
});

export type RoundResultDoc = z.infer<typeof roundResultSchema>;

export const parseRoundResult = (id: string, data: DocumentData): RoundResultDoc | null =>
  parseDoc(roundResultSchema, 'roundResult', id, data);
