import { type Firestore } from 'firebase/firestore';

import { pollBallotsCol, pollsCol, pollVoterDoc } from '../paths';
import {
  type BallotDoc,
  parseBallot,
  parsePoll,
  parseVoter,
  type PollDoc,
  type VoterDoc,
} from '../schemas/poll';
import {
  combineSubscriptions,
  subscribeDoc,
  subscribeQuery,
  type Subscription,
} from '../subscriptions';

/** Every poll of the turnus, unordered; the board splits and sorts them. */
export const subscribePolls = (
  db: Firestore,
  t: string,
  onState: (state: Subscription<readonly PollDoc[]>) => void,
): (() => void) => subscribeQuery(pollsCol(db, t), parsePoll, onState);

/** The player's own marker in one poll: null until they vote. Rules show it to them alone. */
export const subscribeMyVoter = (
  db: Firestore,
  t: string,
  pollId: string,
  playerId: string,
  onState: (state: Subscription<VoterDoc | null>) => void,
): (() => void) => subscribeDoc(pollVoterDoc(db, t, pollId, playerId), parseVoter, onState);

/**
 * A poll's ballots. Rules let a member read them only once they voted or the poll is over, and
 * admins all along, so subscribe only then.
 */
export const subscribeBallots = (
  db: Firestore,
  t: string,
  pollId: string,
  onState: (state: Subscription<readonly BallotDoc[]>) => void,
): (() => void) => subscribeQuery(pollBallotsCol(db, t, pollId), parseBallot, onState);

/**
 * The player's markers in several polls as one state keyed by poll id: loading until every marker
 * has answered, null where they have not voted. Reports straight away when there are no polls.
 */
export const subscribeMyVoters = (
  db: Firestore,
  t: string,
  pollIds: readonly string[],
  playerId: string,
  onState: (state: Subscription<ReadonlyMap<string, VoterDoc | null>>) => void,
): (() => void) => {
  const states = new Map<string, Subscription<VoterDoc | null>>(
    pollIds.map((id) => [id, { status: 'loading' }]),
  );
  onState(combineSubscriptions(states));
  const unsubscribes = pollIds.map((id) =>
    subscribeMyVoter(db, t, id, playerId, (state) => {
      states.set(id, state);
      onState(combineSubscriptions(states));
    }),
  );
  return () => {
    for (const unsubscribe of unsubscribes) unsubscribe();
  };
};
