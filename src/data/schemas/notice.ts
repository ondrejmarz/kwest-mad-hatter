import type { DocumentData } from 'firebase/firestore';
import { z } from 'zod';

import { parseDoc, zDay, zLocalizedText, zPlayerId, zTaskId, zTimestampMillis } from './shared';

/**
 * A notice in a player's inbox (spec 7), stored under `players/{pid}/notices/{auto}` by the commit
 * that ended their pair: the pure `PairNotice` less its recipient (the path names them), plus the
 * doc id and the server-stamped `createdAt`. Rules let only that very commit create one, and only the
 * player and admins read it.
 */
export const noticeSchema = z.object({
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

export type NoticeDoc = z.infer<typeof noticeSchema>;

export const parseNotice = (id: string, data: DocumentData): NoticeDoc | null =>
  parseDoc(noticeSchema, 'notice', id, data);
