import {
  doc,
  type DocumentReference,
  type Firestore,
  runTransaction,
  serverTimestamp,
  type Transaction,
} from 'firebase/firestore';

import type { DomainError } from '../../domain/errors';
import { planApproval, planRejection, type Proposal } from '../../domain/proposal';
import type { LocalizedText } from '../../domain/types';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';
import { OWN_ITEM, type RewardFields, type TaskFields } from '../catalogAdmin';
import {
  playerDoc,
  playerLedgerCol,
  playerNoticesCol,
  proposalDoc,
  rewardsCol,
  tasksCol,
} from '../paths';
import { parseProposal } from '../schemas/proposal';

import { readPlayerOrNull, readTurnus } from './shared';

/** The proposal as it stands now, or null once it was withdrawn or decided elsewhere. */
async function readProposal(
  tx: Transaction,
  db: Firestore,
  t: string,
  id: string,
): Promise<Proposal | null> {
  const snap = await tx.get(proposalDoc(db, t, id));
  return snap.exists() ? parseProposal(snap.id, snap.data()) : null;
}

/**
 * An organizer approves a proposal (spec 5) as the item they settled on, in one commit: the group's
 * new item, named after its author, the proposal gone, the author's coins with their history entry
 * when the group pays for proposals, and the notice that tells them. A proposal withdrawn meanwhile
 * comes back as `PROPOSAL_GONE` and nothing is written.
 */
async function approve(
  db: Firestore,
  t: string,
  id: string,
  itemName: LocalizedText,
  writeItem: (tx: Transaction, proposal: Proposal) => DocumentReference,
): Promise<Result<string, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    return await runTransaction(db, async (tx) => {
      const turnus = await readTurnus(tx, db, t);
      const proposal = await readProposal(tx, db, t, id);
      if (proposal === null) return err({ code: 'PROPOSAL_GONE' });
      const author = await readPlayerOrNull(tx, db, t, proposal.playerId);
      const plan = planApproval(proposal, itemName, turnus.proposalReward, turnus.currentDay);
      const item = writeItem(tx, proposal);
      tx.delete(proposalDoc(db, t, id));
      if (author !== null && plan.entry !== null) {
        tx.update(playerDoc(db, t, author.id), { coins: author.coins + plan.coins });
        tx.set(doc(playerLedgerCol(db, t, author.id)), {
          ...plan.entry,
          seq: 0,
          createdAt: serverTimestamp(),
        });
      }
      tx.set(doc(playerNoticesCol(db, t, proposal.playerId)), {
        ...plan.notice,
        createdAt: serverTimestamp(),
      });
      return ok(item.id);
    });
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}

/** Approves a task proposal as `fields`. Returns the new task's id. */
export const approveTaskProposal = (
  db: Firestore,
  t: string,
  id: string,
  fields: TaskFields,
): Promise<Result<string, DomainError>> =>
  approve(db, t, id, fields.name, (tx, proposal) => {
    const ref = doc(tasksCol(db, t));
    tx.set(ref, {
      ...fields,
      usedByPlayerIds: [],
      ...OWN_ITEM,
      proposedBy: { playerId: proposal.playerId, playerName: proposal.playerName },
    });
    return ref;
  });

/** Approves a reward proposal as `fields`. Returns the new reward's id. */
export const approveRewardProposal = (
  db: Firestore,
  t: string,
  id: string,
  fields: RewardFields,
): Promise<Result<string, DomainError>> =>
  approve(db, t, id, fields.name, (tx, proposal) => {
    const ref = doc(rewardsCol(db, t));
    tx.set(ref, {
      ...fields,
      ...OWN_ITEM,
      proposedBy: { playerId: proposal.playerId, playerName: proposal.playerName },
    });
    return ref;
  });

/**
 * An organizer turns a proposal down with a reason (spec 5): the proposal goes, and its author finds
 * the reason in their inbox.
 */
export async function rejectProposal(
  db: Firestore,
  t: string,
  id: string,
  reason: string,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    return await runTransaction(db, async (tx) => {
      const turnus = await readTurnus(tx, db, t);
      const proposal = await readProposal(tx, db, t, id);
      if (proposal === null) return err({ code: 'PROPOSAL_GONE' });
      const notice = planRejection(proposal, reason, turnus.currentDay);
      if (!notice.ok) return notice;
      tx.delete(proposalDoc(db, t, id));
      tx.set(doc(playerNoticesCol(db, t, proposal.playerId)), {
        ...notice.value,
        createdAt: serverTimestamp(),
      });
      return ok(undefined);
    });
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}
