import { deleteDoc, type Firestore, setDoc } from 'firebase/firestore';

import type { DomainError } from '../../domain/errors';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';
import { claimAttemptDoc, playerAuthDoc } from '../paths';

/**
 * The owner changes their character's PIN (spec 3b). Like a claim, the current PIN goes into a
 * claimAttempt that the rules compare with the private auth doc, so only someone who knows it can
 * change it; the new one is written over it. A wrong current PIN is a denied write.
 */
export async function changeOwnPin(
  db: Firestore,
  t: string,
  playerId: string,
  uid: string,
  currentPin: string,
  newPin: string,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    await setDoc(claimAttemptDoc(db, t, uid), { pin: currentPin });
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
  try {
    await setDoc(playerAuthDoc(db, t, playerId), { recoveryPin: newPin });
    return ok(undefined);
  } catch {
    return err({ code: 'WRONG_PIN' });
  } finally {
    await deleteDoc(claimAttemptDoc(db, t, uid)).catch(() => undefined);
  }
}
