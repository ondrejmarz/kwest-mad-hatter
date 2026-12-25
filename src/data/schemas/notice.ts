import type { DocumentData } from 'firebase/firestore';
import { z } from 'zod';

import { parseDoc, zDay, zLocalizedText, zPlayerId, zTaskId, zTimestampMillis } from './shared';

/**
 * A notice in a player's inbox, stored under `players/{pid}/notices/{auto}` by the commit it tells
 * about, so rules let only that very commit create one, and only the player and admins read it. Two
 * kinds: a pair the other side ended (spec 7), the pure `PairNotice` less its recipient (the path
 * names them), and a proposal the organizer decided (spec 5). Both add the doc id and the
 * server-stamped `createdAt`.
 */
export const pairNoticeSchema = z.object({
  id: z.string(),
  kind: z.enum(['pairCancelled', 'inviteWithdrawn', 'partnerLeft']),
  round: z.enum(['next', 'current']),
  fromPlayerId: zPlayerId,
  fromName: z.string(),
  taskId: zTaskId,
  taskName: zLocalizedText,
  day: zDay,
  createdAt: zTimestampMillis,
});

export const proposalNoticeSchema = z.object({
  id: z.string(),
  kind: z.enum(['proposalApproved', 'proposalRejected']),
  proposalId: z.string(),
  itemKind: z.enum(['task', 'reward']),
  itemName: zLocalizedText,
  reason: z.string(),
  coins: z.number(),
  day: zDay,
  createdAt: zTimestampMillis,
});

export const noticeSchema = z.union([pairNoticeSchema, proposalNoticeSchema]);

export type PairNoticeDoc = z.infer<typeof pairNoticeSchema>;
export type ProposalNoticeDoc = z.infer<typeof proposalNoticeSchema>;
export type NoticeDoc = z.infer<typeof noticeSchema>;

export const isPairNotice = (notice: NoticeDoc): notice is PairNoticeDoc => 'round' in notice;

export const parseNotice = (id: string, data: DocumentData): NoticeDoc | null =>
  parseDoc(noticeSchema, 'notice', id, data);
