import { type Firestore, runTransaction, serverTimestamp } from 'firebase/firestore';

import type { DomainError } from '../../domain/errors';
import type { LibraryProposal } from '../../domain/libraryProposal';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';
import type { RewardFields, TaskFields } from '../catalogAdmin';
import { libraryProposalDoc, libraryRewardDoc, libraryTaskDoc, rewardDoc, taskDoc } from '../paths';
import { parseLibraryProposal } from '../schemas/proposal';

/**
 * The app owner approves a proposal for the library (spec 5) as `fields`, possibly edited and
 * translated, in one commit: a new library item at version 1 under the proposal's own id, the
 * proposal marked approved, and the group's item turned into a copy of the new one, so the group
 * sees it as "from the library" from now on. A proposal decided or withdrawn meanwhile comes back as
 * `PROPOSAL_GONE`.
 */
export async function approveLibraryProposal(
  db: Firestore,
  proposal: LibraryProposal,
  fields: TaskFields | RewardFields,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  const ref = libraryProposalDoc(db, proposal.id);
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const current = snap.exists() ? parseLibraryProposal(snap.id, snap.data()) : null;
      if (current === null || current.status !== 'pending') return err({ code: 'PROPOSAL_GONE' });
      const task = proposal.kind === 'task';
      const itemRef = task
        ? taskDoc(db, proposal.turnusId, proposal.itemId)
        : rewardDoc(db, proposal.turnusId, proposal.itemId);
      // The group may have deleted its item since; the library still takes the proposal.
      const item = await tx.get(itemRef);
      tx.set(task ? libraryTaskDoc(db, proposal.id) : libraryRewardDoc(db, proposal.id), {
        ...fields,
        version: 1,
        updatedAt: serverTimestamp(),
      });
      tx.update(ref, { status: 'approved' });
      if (item.exists()) {
        tx.update(itemRef, { origin: 'library', sourceId: proposal.id, sourceVersion: 1 });
      }
      return ok(undefined);
    });
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}
