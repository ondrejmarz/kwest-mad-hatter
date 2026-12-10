import { type Firestore, runTransaction } from 'firebase/firestore';

import type { DomainError } from '../../domain/errors';
import { planRevert } from '../../domain/ledger';
import { invariant } from '../../lib/invariant';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';
import { playerLedgerDoc } from '../paths';
import { parseLedgerEntry } from '../schemas/ledger';

import { readPlayer, readTurnus, writeAdjustment } from './shared';

/**
 * Undoes an organizer's coin change (spec 9.4) without deleting anything: a new adjustment of the
 * opposite sign, floored like any other and pointing back at the original (`revertsId`), while the
 * original learns who undid it (`revertedBy`) in the same commit. Both stay in the history, which
 * still adds up to the balance. `note` is the undo's reason, already worded by the caller.
 */
export async function revertAdjustment(
  db: Firestore,
  t: string,
  playerId: string,
  entryId: string,
  note: string,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  return runTransaction<Result<void, DomainError>>(db, async (tx) => {
    const turnus = await readTurnus(tx, db, t);
    const player = await readPlayer(tx, db, t, playerId);
    const entryRef = playerLedgerDoc(db, t, playerId, entryId);
    const snap = await tx.get(entryRef);
    const entry = snap.exists() ? parseLedgerEntry(snap.id, snap.data()) : null;
    if (entry === null) return err({ code: 'NOT_AN_ADJUSTMENT' });

    const plan = planRevert(entry, player.coins, turnus.allowNegativeBalance);
    if (!plan.ok) return err(plan.error);
    const revertId = writeAdjustment(tx, db, t, turnus, player, plan.value.delta, note, entryId);
    invariant(revertId !== null, 'a planned revert moves coins');
    tx.update(entryRef, { revertedBy: revertId });
    return ok(undefined);
  });
}
