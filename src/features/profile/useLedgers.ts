import { useEffect, useState } from 'react';

import { db } from '../../data/firebase';
import { subscribePlayerLedger, subscribePlayerLedgers } from '../../data/repositories/ledger';
import type { LedgerEntryDoc } from '../../data/schemas/ledger';
import type { Subscription } from '../../data/subscriptions';

type Ledger = Subscription<readonly LedgerEntryDoc[]>;
type Ledgers = Subscription<ReadonlyMap<string, readonly LedgerEntryDoc[]>>;

const LOADING = { status: 'loading' } as const;
const NO_LEDGER: Ledger = { status: 'ready', data: [], fromCache: false };

/**
 * One player's live coin history (spec 9.1); no player (no character yet) reads as an empty one.
 * The state remembers whose ledger it is, so switching players shows loading rather than the
 * previous player's entries against the new player's balance.
 */
export function usePlayerLedger(turnusId: string | null, playerId: string | null): Ledger {
  const [current, setCurrent] = useState<{ key: string; state: Ledger } | null>(null);

  useEffect(() => {
    if (turnusId === null || playerId === null) return;
    const key = `${turnusId}/${playerId}`;
    return subscribePlayerLedger(db, turnusId, playerId, (state) => setCurrent({ key, state }));
  }, [turnusId, playerId]);

  if (turnusId === null || playerId === null) return NO_LEDGER;
  return current?.key === `${turnusId}/${playerId}` ? current.state : LOADING;
}

/**
 * Several players' live coin histories, keyed by player id (the public-profiles leaderboard). The
 * ids are joined into one string so the listeners are rebuilt only when the set of players
 * changes, not on every roster snapshot (a coin change re-creates the array).
 */
export function usePlayerLedgers(turnusId: string | null, playerIds: readonly string[]): Ledgers {
  const ids = playerIds.join(',');
  const [current, setCurrent] = useState<{ key: string; state: Ledgers } | null>(null);

  useEffect(() => {
    if (turnusId === null) return;
    const key = `${turnusId}/${ids}`;
    const list = ids === '' ? [] : ids.split(',');
    return subscribePlayerLedgers(db, turnusId, list, (state) => setCurrent({ key, state }));
  }, [turnusId, ids]);

  if (turnusId === null) return LOADING;
  return current?.key === `${turnusId}/${ids}` ? current.state : LOADING;
}
