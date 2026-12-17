import { type Firestore, runTransaction } from 'firebase/firestore';

import type { DomainError } from '../../domain/errors';
import type { PlayerId } from '../../domain/ids';
import { pickWithdrawnNotices } from '../../domain/pairNotice';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';
import { taskClaimDoc, taskDoc } from '../paths';
import { parseTask } from '../schemas/catalog';
import { parseTaskClaim } from '../schemas/taskClaim';

import { readPlayer, writeNotices } from './shared';

/**
 * The initiator calls off a same-day pair pick before the partner answers (spec 7). Deleting the
 * claim frees the task for others; the rules let either member of the claim delete it. The invited
 * partner hears about it in their inbox.
 */
export async function cancelPairPick(
  db: Firestore,
  t: string,
  taskId: string,
  day: number,
  myPlayerId: PlayerId,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  return runTransaction<Result<void, DomainError>>(db, async (tx) => {
    const claimRef = taskClaimDoc(db, t, day, taskId);
    const claimSnap = await tx.get(claimRef);
    const claim = claimSnap.exists() ? parseTaskClaim(claimSnap.id, claimSnap.data() ?? {}) : null;
    if (claim === null) return ok(undefined);
    const me = await readPlayer(tx, db, t, myPlayerId);
    const taskSnap = await tx.get(taskDoc(db, t, taskId));
    const taskName = parseTask(taskSnap.id, taskSnap.data() ?? {})?.name ?? {
      cs: '',
      en: '',
      de: '',
    };

    tx.delete(claimRef);
    writeNotices(tx, db, t, pickWithdrawnNotices(claim, me, taskName, claim.day));
    return ok(undefined);
  });
}
