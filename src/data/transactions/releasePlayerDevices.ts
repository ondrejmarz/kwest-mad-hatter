import { type Firestore, writeBatch } from 'firebase/firestore';

import type { DomainError } from '../../domain/errors';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';
import { ownerIndexDoc, playerDoc } from '../paths';

/**
 * An organizer releases a character from every device it is claimed on (spec 9.4): its
 * `ownerUids` empties and each of those devices' reverse index goes in the same batch, since the
 * index is what lets a device act as the character. Each device then sees itself without one and
 * needs the PIN to get it back.
 */
export async function releasePlayerDevices(
  db: Firestore,
  t: string,
  playerId: string,
  ownerUids: readonly string[],
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  const batch = writeBatch(db);
  batch.update(playerDoc(db, t, playerId), { ownerUids: [] });
  for (const uid of ownerUids) batch.delete(ownerIndexDoc(db, t, uid));
  try {
    await batch.commit();
    return ok(undefined);
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}
