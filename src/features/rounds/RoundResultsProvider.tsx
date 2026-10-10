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
import { subscribeRoundResult } from '../../data/repositories/roundResults';
import type { RoundResultDoc } from '../../data/schemas/roundResult';
import type { Subscription } from '../../data/subscriptions';
import { usePersistentState } from '../../platform/storage/usePersistentState';
import { useOpenDialogCount } from '../../ui/openDialogs';
import { useMyPlayer, useSession, useTurnus } from '../session';

import { RoundResultDialog } from './RoundResultDialog';

interface RoundResultsValue {
  /** The player's result of the round evaluated last; null before then or without a character. */
  readonly result: RoundResultDoc | null;
  /** True until this device has seen the result: it is about to open, or open for the first time. */
  readonly pending: boolean;
  readonly open: () => void;
}

const RoundResultsContext = createContext<RoundResultsValue | null>(null);

/**
 * The player's account of the round evaluated last (spec 6), for the whole game shell. The first
 * time this device sees it, it opens on its own, as soon as no other dialog is open, so it never
 * lands on top of something the player is doing; after that it opens on request until the next
 * evaluation replaces it. The round seen last is remembered per device, group and character.
 */
export function RoundResultsProvider({ children }: { children: ReactNode }) {
  const { turnus, uid } = useSession();
  const turnusState = useTurnus();
  const myPlayer = useMyPlayer();
  const otherDialogs = useOpenDialogCount();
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

  const result = state.status === 'ready' ? state.data : null;
  const [seenDay, setSeenDay] = usePersistentState<number | null>(
    `kwest.results.seen.${turnusId ?? ''}.${playerId ?? ''}`,
    null,
  );
  const [isOpen, setIsOpen] = useState(false);
  const unseen = result !== null && (seenDay === null || seenDay < result.day);
  if (!isOpen && unseen && otherDialogs === 0) setIsOpen(true);

  const open = useCallback(() => setIsOpen(true), []);
  const value = useMemo<RoundResultsValue>(
    () => ({ result, pending: unseen, open }),
    [result, unseen, open],
  );
  const close = (): void => {
    setIsOpen(false);
    if (result !== null) setSeenDay(result.day);
  };

  return (
    <RoundResultsContext.Provider value={value}>
      {children}
      {isOpen && result !== null && <RoundResultDialog result={result} onClose={close} />}
    </RoundResultsContext.Provider>
  );
}

export function useRoundResults(): RoundResultsValue {
  const context = useContext(RoundResultsContext);
  if (!context) {
    throw new Error('useRoundResults must be used within a RoundResultsProvider');
  }
  return context;
}
