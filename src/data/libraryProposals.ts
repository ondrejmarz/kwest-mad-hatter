import { doc, type Firestore, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

import type { DomainError } from '../domain/errors';
import type { RewardContent, TaskContent } from '../domain/library';
import { validateReason } from '../domain/proposal';
import type { ProposedBy } from '../domain/types';
import { err, ok, type Result } from '../lib/result';
import { isOnline } from '../platform/connectivity/isOnline';

import { libraryProposalDoc, libraryProposalsCol } from './paths';

/** Who sends an item to the library and from where (spec 5). */
export interface LibraryProposalSource {
  readonly turnusId: string;
  readonly turnusName: string;
  readonly itemId: string;
  /** The organizer's character; null for an organizer without one. */
  readonly proposedByName: string | null;
  /** The player whose proposal the item was. */
  readonly proposedBy: ProposedBy | null;
}

type LibraryProposalItem =
  | { readonly kind: 'task'; readonly item: TaskContent & { readonly manualCoins: boolean } }
  | { readonly kind: 'reward'; readonly item: RewardContent };

/**
 * An organizer sends one of the group's own items to the library (spec 5): a snapshot of what it
 * says, waiting on the app owner. Needs the network, so the organizer sees at once that it went.
 */
export async function proposeToLibrary(
  db: Firestore,
  source: LibraryProposalSource,
  proposal: LibraryProposalItem,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    await setDoc(doc(libraryProposalsCol(db)), {
      ...proposal,
      ...source,
      status: 'pending',
      ownerNote: '',
      createdAt: serverTimestamp(),
    });
    return ok(undefined);
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}

/** The app owner turns a proposal for the library down, with the reason the organizers will see. */
export async function rejectLibraryProposal(
  db: Firestore,
  id: string,
  reason: string,
): Promise<Result<void, DomainError>> {
  const checked = validateReason(reason);
  if (!checked.ok) return checked;
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    await updateDoc(libraryProposalDoc(db, id), { status: 'rejected', ownerNote: checked.value });
    return ok(undefined);
  } catch {
    return err({ code: 'PROPOSAL_GONE' });
  }
}
