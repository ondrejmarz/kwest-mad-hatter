import { deleteDoc, type Firestore, serverTimestamp, setDoc } from 'firebase/firestore';

import type { DomainError } from '../domain/errors';
import type { PlayerId } from '../domain/ids';
import { MAX_PENDING_PROPOSALS, type ProposalDraft, proposalId } from '../domain/proposal';
import { err, ok, type Result } from '../lib/result';
import { isOnline } from '../platform/connectivity/isOnline';

import { proposalDoc } from './paths';

/**
 * A player sends a proposal into one of their free slots (spec 5). It needs the network, so the
 * player learns at once whether it went: the rules refuse a slot that is taken, which is also how two
 * devices of one character never overwrite each other.
 */
export async function submitProposal(
  db: Firestore,
  t: string,
  playerId: PlayerId,
  playerName: string,
  slot: number,
  draft: ProposalDraft,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    await setDoc(proposalDoc(db, t, proposalId(playerId, slot)), {
      ...draft,
      playerId,
      playerName,
      createdAt: serverTimestamp(),
    });
    return ok(undefined);
  } catch {
    return err({ code: 'PROPOSAL_SLOTS_FULL', max: MAX_PENDING_PROPOSALS });
  }
}

/** The author withdraws a waiting proposal; a plain delete, which queues offline. */
export const withdrawProposal = (db: Firestore, t: string, id: string): Promise<void> =>
  deleteDoc(proposalDoc(db, t, id));
