import {
  type Firestore,
  runTransaction,
  serverTimestamp,
  Timestamp,
  type Transaction,
} from 'firebase/firestore';

import type { DomainError } from '../../domain/errors';
import { type GroupDraft, newGroup, validateGroupDraft } from '../../domain/group';
import { INVITE_CODE_LENGTH, inviteExpiresAt, type OrganizerInvite } from '../../domain/organizers';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';
import { randomCode } from '../../platform/random/randomCode';
import { configDoc, organizerInviteDoc, turnusDoc } from '../paths';

export interface CreatedGroup {
  readonly turnusId: string;
  readonly slug: string;
  readonly invite: OrganizerInvite;
}

/**
 * The app owner founds a group (spec 2), all in one commit: the group doc under its slug, hidden
 * until the owner opens it; its group code in `private/config` (no admin code: organizers come in
 * by invite); and the first organizer invite. A slug someone already took fails without writing.
 * Tasks and rewards come later, by the organizer's TSV import.
 */
export async function createGroup(
  db: Firestore,
  uid: string,
  draft: GroupDraft,
): Promise<Result<CreatedGroup, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  // A malformed slug is no path to read; it fails here before anything is touched.
  const checked = validateGroupDraft(draft, []);
  if (!checked.ok) return checked;
  const slug = checked.value.slug;
  const now = Date.now();
  const invite: OrganizerInvite = {
    code: randomCode(INVITE_CODE_LENGTH),
    createdAt: now,
    expiresAt: inviteExpiresAt(now),
    createdBy: uid,
  };

  try {
    return await runTransaction(db, async (tx: Transaction) => {
      const existing = await tx.get(turnusDoc(db, slug));
      const valid = validateGroupDraft(draft, existing.exists() ? [slug] : []);
      if (!valid.ok) return valid;
      tx.set(turnusDoc(db, slug), newGroup(valid.value));
      tx.set(configDoc(db, slug), { playerCode: valid.value.playerCode });
      tx.set(organizerInviteDoc(db, slug, invite.code), {
        createdAt: serverTimestamp(),
        expiresAt: Timestamp.fromMillis(invite.expiresAt),
        createdBy: uid,
      });
      return ok({ turnusId: slug, slug, invite });
    });
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}
