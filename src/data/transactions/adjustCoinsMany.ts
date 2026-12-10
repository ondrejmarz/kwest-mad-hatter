import { type Firestore, runTransaction } from 'firebase/firestore';

import type { DomainError } from '../../domain/errors';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';

import { readPlayer, readTurnus, writeAdjustment } from './shared';

/**
 * How many players one bulk change can reach: each costs two writes (the balance and its history
 * entry), and Firestore takes at most 500 writes in one transaction.
 */
export const MAX_BULK_ADJUST_PLAYERS = 250;

/**
 * The same coin change for several players at once (spec 9.4), say a bonus for the whole group or
 * a fix after a wrong evaluation. One transaction, so either everyone gets it or nobody does; each
 * player is floored on their own balance and gets their own history entry with the note.
 */
export async function adjustCoinsMany(
  db: Firestore,
  t: string,
  playerIds: readonly string[],
  delta: number,
  note: string,
): Promise<Result<void, DomainError>> {
  const ids = [...new Set(playerIds)];
  if (ids.length > MAX_BULK_ADJUST_PLAYERS) {
    return err({ code: 'TOO_MANY_PLAYERS', max: MAX_BULK_ADJUST_PLAYERS });
  }
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  await runTransaction(db, async (tx) => {
    const turnus = await readTurnus(tx, db, t);
    const players = await Promise.all(ids.map((id) => readPlayer(tx, db, t, id)));
    for (const player of players) writeAdjustment(tx, db, t, turnus, player, delta, note);
  });
  return ok(undefined);
}
