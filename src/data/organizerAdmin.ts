import {
  deleteDoc,
  deleteField,
  type Firestore,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';

import type { DomainError } from '../domain/errors';
import { INVITE_CODE_LENGTH, inviteExpiresAt, type OrganizerInvite } from '../domain/organizers';
import { err, ok, type Result } from '../lib/result';
import { isOnline } from '../platform/connectivity/isOnline';
import { randomCode } from '../platform/random/randomCode';

import { configDoc, organizerInviteDoc, turnusDoc } from './paths';

/**
 * A one-time organizer invite (spec 2), made by an organizer of the group or the app owner. The
 * code is the doc id: the rules refuse to overwrite one, so the rare clash of two random codes fails
 * and a fresh code is tried. It lives a day; the rules check the expiry against the server's clock.
 */
export async function createOrganizerInvite(
  db: Firestore,
  t: string,
  uid: string,
): Promise<Result<OrganizerInvite, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const now = Date.now();
    const invite: OrganizerInvite = {
      code: randomCode(INVITE_CODE_LENGTH),
      createdAt: now,
      expiresAt: inviteExpiresAt(now),
      createdBy: uid,
    };
    try {
      await setDoc(organizerInviteDoc(db, t, invite.code), {
        createdAt: serverTimestamp(),
        expiresAt: Timestamp.fromMillis(invite.expiresAt),
        createdBy: uid,
      });
      return ok(invite);
    } catch {
      // A taken code is an update the rules refuse; try a fresh one.
    }
  }
  return err({ code: 'REQUIRES_ONLINE' });
}

/** Cancels an unused (or expired) invite. */
export async function cancelOrganizerInvite(
  db: Firestore,
  t: string,
  code: string,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    await deleteDoc(organizerInviteDoc(db, t, code));
    return ok(undefined);
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}

/**
 * The app owner opens a group to players or archives it (spec 2): a hidden group is missing from
 * the entry screen's list, though its members keep playing in it.
 */
export async function setGroupArchived(
  db: Firestore,
  t: string,
  archived: boolean,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    await updateDoc(turnusDoc(db, t), { archived });
    return ok(undefined);
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}

/**
 * The app owner switches a group's shared admin code off (spec 2): it leaves `private/config`, and
 * from then on only an invite makes an organizer. Organizers so far stay organizers.
 */
export async function disableAdminCode(
  db: Firestore,
  t: string,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    await setDoc(configDoc(db, t), { adminCode: deleteField() }, { merge: true });
    return ok(undefined);
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}
