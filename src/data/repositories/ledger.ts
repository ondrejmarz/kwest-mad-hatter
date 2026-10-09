import { type Firestore } from 'firebase/firestore';

import { playerLedgerCol } from '../paths';
import { type LedgerEntryDoc, parseLedgerEntry } from '../schemas/ledger';
import { combineSubscriptions, subscribeQuery, type Subscription } from '../subscriptions';

/**
 * A player's coin history (spec 9.1) — every entry, unordered; the view sorts by `createdAt`/`seq`.
 * Rules expose the collection to the character's owner and admins, and to every member while the
 * turnus has public profiles on.
 */
export const subscribePlayerLedger = (
  db: Firestore,
  t: string,
  playerId: string,
  onState: (state: Subscription<readonly LedgerEntryDoc[]>) => void,
): (() => void) => subscribeQuery(playerLedgerCol(db, t, playerId), parseLedgerEntry, onState);

/**
 * Several players' coin histories as one state keyed by player id — the public-profiles
 * leaderboard. One listener per player; the state is loading until every ledger has answered, and
 * reports straight away when there are no players at all. Readable only with public profiles on.
 */
export const subscribePlayerLedgers = (
  db: Firestore,
  t: string,
  playerIds: readonly string[],
  onState: (state: Subscription<ReadonlyMap<string, readonly LedgerEntryDoc[]>>) => void,
): (() => void) => {
  const states = new Map<string, Subscription<readonly LedgerEntryDoc[]>>(
    playerIds.map((id) => [id, { status: 'loading' }]),
  );
  onState(combineSubscriptions(states));
  const unsubscribes = playerIds.map((id) =>
    subscribePlayerLedger(db, t, id, (state) => {
      states.set(id, state);
      onState(combineSubscriptions(states));
    }),
  );
  return () => {
    for (const unsubscribe of unsubscribes) unsubscribe();
  };
};
