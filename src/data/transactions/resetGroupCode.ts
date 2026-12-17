import { type Firestore, getDoc, writeBatch } from 'firebase/firestore';

import type { DomainError } from '../../domain/errors';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';
import { configDoc, memberDoc, roleDoc, turnusDoc } from '../paths';
import { parseTurnus } from '../schemas/turnus';

/**
 * An organizer replaces the group code and signs every device out of the group (spec 3, 11). The
 * new code goes into `private/config` and the turnus moves on to the next membership generation,
 * which the rules check on every member: a membership from the previous one stops counting, so
 * every device, other organizers too, has to enter the new code again. Characters stay with their
 * devices. The organizer resetting it carries their own membership into the new generation in the
 * same batch, so this device stays in. The organizer code does not change.
 */
export async function resetGroupCode(
  db: Firestore,
  t: string,
  uid: string,
  playerCode: string,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    const snap = await getDoc(turnusDoc(db, t));
    const epoch = (parseTurnus(snap.id, snap.data() ?? {})?.memberEpoch ?? 0) + 1;
    const batch = writeBatch(db);
    batch.set(configDoc(db, t), { playerCode }, { merge: true });
    batch.update(turnusDoc(db, t), { memberEpoch: epoch });
    batch.update(memberDoc(db, t, uid), { epoch });
    // Only an admin can do this, so the mirrored role is known; set, so a missing one is mended.
    batch.set(roleDoc(db, t, uid), { role: 'admin', epoch });
    await batch.commit();
    return ok(undefined);
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}
