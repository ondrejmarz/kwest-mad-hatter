import { type Firestore, runTransaction } from 'firebase/firestore';

import { pairPartnerOf } from '../../domain/activeTask';
import type { DomainError } from '../../domain/errors';
import type { PlayerId } from '../../domain/ids';
import { partnerLeftNotice } from '../../domain/pairNotice';
import { leavePairTask as decideLeave } from '../../domain/pickTask';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';
import { playerDoc, taskClaimDoc } from '../paths';

import { readPlayer, readPlayerOrNull, readTurnus, writeNotices } from './shared';

/**
 * A member calls off the current round's pair task for both (spec 7): one commit takes the task from
 * both members, who then need a pick again, releases its claim marker so the task is free for others,
 * and tells the partner in their inbox. The rules let a member clear their own pair task only in a
 * commit that clears the partner's too.
 */
export async function leavePairTask(
  db: Firestore,
  t: string,
  myPlayerId: PlayerId,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  return runTransaction<Result<void, DomainError>>(db, async (tx) => {
    const turnus = await readTurnus(tx, db, t);
    const me = await readPlayer(tx, db, t, myPlayerId);
    const partner = await readPlayerOrNull(tx, db, t, pairPartnerOf(me.activeTask));
    const decided = decideLeave(me, partner, turnus);
    if (!decided.ok) return err(decided.error);
    const { task, release } = decided.value;
    const claimRef = taskClaimDoc(db, t, turnus.currentDay, task.taskId);
    const claimSnap = await tx.get(claimRef);

    tx.update(playerDoc(db, t, myPlayerId), { activeTask: null, needsPick: true });
    if (release !== null) {
      tx.update(playerDoc(db, t, release), { activeTask: null, needsPick: true });
      writeNotices(tx, db, t, [partnerLeftNotice(release, me, task, turnus.currentDay)]);
    }
    if (claimSnap.exists()) tx.delete(claimRef);
    return ok(undefined);
  });
}
