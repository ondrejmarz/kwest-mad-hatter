import { type Firestore, runTransaction } from 'firebase/firestore';

import type { DomainError } from '../../domain/errors';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';

import { readPlayer, readTurnus, writeAdjustment } from './shared';

/**
 * An organizer's manual coin change (spec 9.4), needed for effects the game decides off-app
 * (e.g. "Raketa"). Respects the floor rule and records the change, with the organizer's `note` as
 * its reason, in the player's coin history (spec 9.1).
 */
export async function adjustCoins(
  db: Firestore,
  t: string,
  playerId: string,
  delta: number,
  note = '',
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  await runTransaction(db, async (tx) => {
    const turnus = await readTurnus(tx, db, t);
    const player = await readPlayer(tx, db, t, playerId);
    writeAdjustment(tx, db, t, turnus, player, delta, note);
  });
  return ok(undefined);
}
