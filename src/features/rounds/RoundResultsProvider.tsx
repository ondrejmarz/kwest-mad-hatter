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
  /** Whether the player has accepted the result here, which takes it off the board. */
  readonly accepted: boolean;
  readonly open: () => void;
  readonly accept: () => void;
}

const RoundResultsContext = createContext<RoundResultsValue | null>(null);

/**
 * The player's account of the round evaluated last (spec 6), for the whole game shell. The first
 * time this device sees it, it opens on its own, as soon as no other dialog is open, so it never
 * lands on top of something the player is doing; after that it opens on request until the next
 * evaluation replaces it. It also waits on the board until the player accepts it, there or in the
 * dialog. The round seen last and the round accepted last are remembered per device, group and
 * character.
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
  const [acceptedDay, setAcceptedDay] = usePersistentState<number | null>(
    `kwest.results.accepted.${turnusId ?? ''}.${playerId ?? ''}`,
    null,
  );
  const [isOpen, setIsOpen] = useState(false);
  const unseen = result !== null && (seenDay === null || seenDay < result.day);
  const accepted = result !== null && acceptedDay !== null && acceptedDay >= result.day;
  if (!isOpen && unseen && otherDialogs === 0) setIsOpen(true);

  const resultDay = result?.day ?? null;
  const open = useCallback(() => setIsOpen(true), []);
  const accept = useCallback(() => {
    if (resultDay === null) return;
    setAcceptedDay(resultDay);
    setSeenDay(resultDay);
    setIsOpen(false);
  }, [resultDay, setAcceptedDay, setSeenDay]);
  const value = useMemo<RoundResultsValue>(
    () => ({ result, pending: unseen, accepted, open, accept }),
    [result, unseen, accepted, open, accept],
  );
  const close = (): void => {
    setIsOpen(false);
    if (result !== null) setSeenDay(result.day);
  };

  return (
    <RoundResultsContext.Provider value={value}>
      {children}
      {isOpen && result !== null && (
        <RoundResultDialog
          result={result}
          onClose={close}
          {...(accepted ? {} : { onAccept: accept })}
        />
      )}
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
