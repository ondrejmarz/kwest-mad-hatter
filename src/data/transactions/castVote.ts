import { doc, type Firestore, FirestoreError, runTransaction } from 'firebase/firestore';

import type { DomainError } from '../../domain/errors';
import { validateChoices } from '../../domain/poll';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';
import { pollBallotDoc, pollBallotsCol, pollDoc, pollVoterDoc } from '../paths';
import { parsePoll, parseVoter } from '../schemas/poll';

/**
 * A character votes in a poll, or changes the vote. The first vote writes a ballot with a
 * fresh id together with the voter's own marker pointing at it; a later one rewrites that ballot. An
 * anonymous poll's ballot carries no name, so only the marker, which nobody else can read, ties it to
 * the voter. The rules check the choices against the poll and its deadline against the server clock;
 * a vote they refuse is reported as the poll being over.
 */
export async function castVote(
  db: Firestore,
  t: string,
  pollId: string,
  playerId: string,
  choices: readonly number[],
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    return await runTransaction(db, async (tx): Promise<Result<void, DomainError>> => {
      const pollSnap = await tx.get(pollDoc(db, t, pollId));
      const poll = pollSnap.exists() ? parsePoll(pollSnap.id, pollSnap.data()) : null;
      if (poll === null) return err({ code: 'POLL_CLOSED' });
      const voterSnap = await tx.get(pollVoterDoc(db, t, pollId, playerId));
      const voter = voterSnap.exists() ? parseVoter(voterSnap.id, voterSnap.data()) : null;

      const checked = validateChoices(poll, choices, Date.now());
      if (!checked.ok) return checked;
      const ballot = poll.anonymous
        ? { choices: checked.value }
        : { choices: checked.value, playerId };
      if (voter === null) {
        const ballotRef = doc(pollBallotsCol(db, t, pollId));
        tx.set(ballotRef, ballot);
        tx.set(pollVoterDoc(db, t, pollId, playerId), { ballotId: ballotRef.id });
      } else {
        tx.set(pollBallotDoc(db, t, pollId, voter.ballotId), ballot);
      }
      return ok(undefined);
    });
  } catch (error) {
    if (error instanceof FirestoreError && error.code === 'permission-denied') {
      return err({ code: 'POLL_CLOSED' });
    }
    return err({ code: 'REQUIRES_ONLINE' });
  }
}
