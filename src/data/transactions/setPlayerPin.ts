import { type Firestore, setDoc } from 'firebase/firestore';

import type { DomainError } from '../../domain/errors';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';
import { playerAuthDoc } from '../paths';

/**
 * An organizer sets a character's PIN without knowing the old one (spec 9.4), for a player who
 * forgot theirs or whose PIN got around. The devices already on the character stay on it; to
 * drop them too there is `releasePlayerDevices`.
 */
export async function setPlayerPin(
  db: Firestore,
  t: string,
  playerId: string,
  pin: string,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    await setDoc(playerAuthDoc(db, t, playerId), { recoveryPin: pin });
    return ok(undefined);
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}
