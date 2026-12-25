import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { db } from '../../data/firebase';
import { deleteOlderRoundResults, deleteRoundResult } from '../../data/notices';
import { subscribeRoundResult } from '../../data/repositories/roundResults';
import type { RoundResultDoc } from '../../data/schemas/roundResult';
import type { Subscription } from '../../data/subscriptions';
import { usePersistentState } from '../../platform/storage/usePersistentState';
import { useMyPlayer, useSession, useTurnus } from '../session';

interface RoundResultsValue {
  /** The player's result of the round evaluated last; null before then or without a character. */
  readonly result: RoundResultDoc | null;
  /** True while the result is still being read. */
  readonly loading: boolean;
  /** Whether the player has accepted the result here, which takes it off the board. */
  readonly accepted: boolean;
  readonly accept: () => void;
}

const RoundResultsContext = createContext<RoundResultsValue | null>(null);

/**
 * The player's account of the round evaluated last (spec 6), for the whole game shell. It never
 * opens on its own: it waits as a notice in "Čeká na tebe" on the board, which opens it on a page of
 * its own (`/board/results`), until the player accepts it there; accepting deletes it, on every
 * device of the character, and the results of rounds before it are deleted on their own. The round
 * accepted last is remembered per device, group and character.
 */
export function RoundResultsProvider({ children }: { children: ReactNode }) {
  const { turnus, uid } = useSession();
  const turnusState = useTurnus();
  const myPlayer = useMyPlayer();
  const turnusId = turnus?.id ?? null;
  const playerId = myPlayer?.id ?? null;
  const currentDay =
    turnusState.status === 'ready' && turnusState.data !== null
      ? turnusState.data.currentDay
      : null;
  const evaluatedDay = currentDay !== null && currentDay > 1 ? currentDay - 1 : null;

  const [state, setState] = useState<Subscription<RoundResultDoc | null>>({ status: 'loading' });
  useEffect(() => {
    if (turnusId === null || uid === null || playerId === null || evaluatedDay === null) {
      setState({ status: 'ready', data: null, fromCache: false });
      return;
    }
    setState({ status: 'loading' });
    return subscribeRoundResult(db, turnusId, playerId, evaluatedDay, setState);
  }, [turnusId, uid, playerId, evaluatedDay]);

  // Results of earlier rounds are never shown again; the character's device clears them away.
  useEffect(() => {
    if (turnusId === null || uid === null || playerId === null || evaluatedDay === null) return;
    void deleteOlderRoundResults(db, turnusId, playerId, evaluatedDay).catch(() => undefined);
  }, [turnusId, uid, playerId, evaluatedDay]);

  const result = state.status === 'ready' ? state.data : null;
  const [acceptedDay, setAcceptedDay] = usePersistentState<number | null>(
    `kwest.results.accepted.${turnusId ?? ''}.${playerId ?? ''}`,
    null,
  );
  const accepted = result !== null && acceptedDay !== null && acceptedDay >= result.day;

  const resultDay = result?.day ?? null;
  // Accepting deletes the account of the round as well (spec 7): the board needs it no more, the
  // character's other devices let it go with it, and nothing piles up in the DB.
  const accept = useCallback(() => {
    if (resultDay === null) return;
    setAcceptedDay(resultDay);
    if (turnusId !== null && playerId !== null) {
      void deleteRoundResult(db, turnusId, playerId, resultDay).catch(() => undefined);
    }
  }, [resultDay, setAcceptedDay, turnusId, playerId]);
  const loading = state.status === 'loading';
  const value = useMemo<RoundResultsValue>(
    () => ({ result, loading, accepted, accept }),
    [result, loading, accepted, accept],
  );

  return <RoundResultsContext.Provider value={value}>{children}</RoundResultsContext.Provider>;
}

export function useRoundResults(): RoundResultsValue {
  const context = useContext(RoundResultsContext);
  if (!context) {
    throw new Error('useRoundResults must be used within a RoundResultsProvider');
  }
  return context;
}
