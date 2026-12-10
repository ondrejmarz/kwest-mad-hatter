import { type Firestore, writeBatch } from 'firebase/firestore';

import type { DomainError } from '../../domain/errors';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';
import { memberDoc, roleDoc } from '../paths';

/**
 * An organizer or the app owner demotes another organizer to player (spec 2): the device's members
 * doc (rules-only) and its mirrored roles doc drop to `player` in one batch, so the device sees the
 * change at once and keeps playing as before. Its character stays with it. Demoting oneself goes
 * through `leaveAdmin` instead.
 */
export async function removeOrganizer(
  db: Firestore,
  t: string,
  uid: string,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  const batch = writeBatch(db);
  batch.update(memberDoc(db, t, uid), { role: 'player' });
  batch.update(roleDoc(db, t, uid), { role: 'player' });
  try {
    await batch.commit();
    return ok(undefined);
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}
