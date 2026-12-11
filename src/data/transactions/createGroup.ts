import { type Firestore, runTransaction, type Transaction } from 'firebase/firestore';

import type { DomainError } from '../../domain/errors';
import { type GroupDraft, type GroupSetup, newGroup, validateGroupDraft } from '../../domain/group';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';
import { configDoc, turnusDoc } from '../paths';

export interface CreatedGroup {
  readonly turnusId: string;
  readonly slug: string;
}

/**
 * The app owner founds a group (spec 2, 4), the first of its writes: the group doc under its slug,
 * hidden and carrying what it is still to receive (`setup`), and its group code in `private/config`
 * (no admin code: organizers come in by invite). A slug someone already took fails without writing.
 * The tasks and rewards follow in batches (`fillGroup`), then `finishGroup` clears the setup.
 */
export async function createGroup(
  db: Firestore,
  draft: GroupDraft,
  setup: GroupSetup,
): Promise<Result<CreatedGroup, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  // A malformed slug is no path to read; it fails here before anything is touched.
  const checked = validateGroupDraft(draft, []);
  if (!checked.ok) return checked;
  const slug = checked.value.slug;

  try {
    return await runTransaction(db, async (tx: Transaction) => {
      const existing = await tx.get(turnusDoc(db, slug));
      const valid = validateGroupDraft(draft, existing.exists() ? [slug] : []);
      if (!valid.ok) return valid;
      tx.set(turnusDoc(db, slug), newGroup(valid.value, setup));
      tx.set(configDoc(db, slug), { playerCode: valid.value.playerCode });
      return ok({ turnusId: slug, slug });
    });
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}
