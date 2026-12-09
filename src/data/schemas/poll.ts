import type { DocumentData } from 'firebase/firestore';
import { z } from 'zod';

import { PollId } from '../../domain/ids';

import { parseDoc, zPlayerId, zTimestampMillis } from './shared';

/**
 * A poll on the board, `turnuses/{t}/polls/{pollId}`. Written by admins only; the rules
 * read `options`, `multiple`, `anonymous`, `deadline` and `closedAt` to check every vote.
 */
export const pollSchema = z.object({
  id: z.string().min(1).transform(PollId),
  title: z.string(),
  description: z.string().default(''),
  options: z.array(z.string()).readonly(),
  multiple: z.boolean(),
  anonymous: z.boolean(),
  deadline: zTimestampMillis.nullable().default(null),
  closedAt: zTimestampMillis.nullable().default(null),
  createdAt: zTimestampMillis,
});

export type PollDoc = z.infer<typeof pollSchema>;

export const parsePoll = (id: string, data: DocumentData): PollDoc | null =>
  parseDoc(pollSchema, 'poll', id, data);

/** A ballot: the chosen option positions, and the voter only in a public poll. */
export const ballotSchema = z.object({
  id: z.string(),
  choices: z.array(z.number().int()).readonly(),
  playerId: zPlayerId.nullable().default(null),
});

export type BallotDoc = z.infer<typeof ballotSchema>;

export const parseBallot = (id: string, data: DocumentData): BallotDoc | null =>
  parseDoc(ballotSchema, 'ballot', id, data);

/** The voter's own marker: which ballot is theirs. Only they can read it. */
export const voterSchema = z.object({
  id: z.string(),
  ballotId: z.string().min(1),
});

export type VoterDoc = z.infer<typeof voterSchema>;

export const parseVoter = (id: string, data: DocumentData): VoterDoc | null =>
  parseDoc(voterSchema, 'voter', id, data);
