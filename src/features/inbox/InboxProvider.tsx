import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import type { TaskId } from '../../domain/ids';
import type { Task } from '../../domain/types';
import { usePersistentState } from '../../platform/storage/usePersistentState';
import { useOpenDialogCount } from '../../ui/openDialogs';
import { useRoundResults } from '../rounds';
import {
  useCatalogTasks,
  useMyInvites,
  useMyPlayer,
  useMyReservation,
  useSession,
  useTaskClaims,
  useTurnus,
} from '../session';

import { InboxDialog } from './InboxDialog';
import { acceptedInviterIds, answerKey, inviteEntries, sortInvites } from './inviteEntries';
import { InvitePopup } from './InvitePopup';

interface InboxValue {
  /** What waits on the player plus what is new to this device: the number on the bell. */
  readonly count: number;
  readonly openInbox: () => void;
}

const InboxContext = createContext<InboxValue | null>(null);

/** The stored keys still worth keeping, so the lists never outgrow what is live. */
function keep(keys: readonly string[], live: readonly string[]): string[] {
  return [...new Set(keys)].filter((key) => live.includes(key));
}

/**
 * The player's inbox for the whole game shell (spec 7): the pair invites they are part of, both
 * kinds and both sides, and the last round's results. A new invite opens on its own once, as soon as
 * no other dialog is open and the round's results have had their turn; everything else waits behind
 * the bell. What this device has read and which invites it has already shown are kept per group and
 * character.
 */
export function InboxProvider({ children }: { children: ReactNode }) {
  const { turnus } = useSession();
  const myPlayer = useMyPlayer();
  const turnusState = useTurnus();
  const tasksState = useCatalogTasks();
  const invitesState = useMyInvites();
  const mineState = useMyReservation();
  const claimsState = useTaskClaims();
  const roundResults = useRoundResults();
  const otherDialogs = useOpenDialogCount();

  const myPlayerId = myPlayer?.id ?? null;
  const scope = `${turnus?.id ?? ''}.${myPlayerId ?? ''}`;
  const [readKeys, setReadKeys] = usePersistentState<readonly string[]>(
    `kwest.inbox.read.${scope}`,
    [],
  );
  const [poppedKeys, setPoppedKeys] = usePersistentState<readonly string[]>(
    `kwest.inbox.popped.${scope}`,
    [],
  );
  const [inboxOpen, setInboxOpen] = useState(false);
  const [popupKey, setPopupKey] = useState<string | null>(null);

  const currentDay =
    turnusState.status === 'ready' && turnusState.data !== null
      ? turnusState.data.currentDay
      : null;
  const loaded =
    invitesState.status === 'ready' &&
    mineState.status === 'ready' &&
    claimsState.status === 'ready';
  const entries = useMemo(() => {
    if (myPlayerId === null || currentDay === null) return [];
    if (invitesState.status !== 'ready' || mineState.status !== 'ready') return [];
    if (claimsState.status !== 'ready') return [];
    const tasksById = new Map<TaskId, Task>(
      tasksState.status === 'ready' ? tasksState.data.map((task) => [task.id, task]) : [],
    );
    return inviteEntries({
      myPlayerId,
      currentDay,
      mine: mineState.data,
      received: invitesState.data,
      claims: claimsState.data,
      tasksById,
    });
  }, [myPlayerId, currentDay, invitesState, mineState, claimsState, tasksState]);

  const { waiting, active } = sortInvites(entries);
  const waitingKeys = waiting.map((entry) => entry.key);
  const answerKeys = active.flatMap((entry) => answerKey(entry) ?? []);
  // A partner's answer to the player's own invite is news until this device has shown it.
  const answeredAnew = active.filter((entry) => {
    const key = answerKey(entry);
    return key !== null && !readKeys.includes(key);
  });
  const unreadAnswers = answeredAnew.flatMap((entry) => answerKey(entry) ?? []);
  const freshKeys = new Set(answeredAnew.map((entry) => entry.key));
  const leaveInviterIds = acceptedInviterIds(entries);
  const count = waiting.length + unreadAnswers.length + (roundResults.pending ? 1 : 0);

  // A new invite opens once on its own, after the round's results and never over another dialog. One
  // whose sender called it off while it was open just closes.
  const popup =
    popupKey !== null ? (entries.find((entry) => entry.key === popupKey) ?? null) : null;
  if (popupKey !== null && popup === null) setPopupKey(null);
  const candidate = waiting.find((entry) => !poppedKeys.includes(entry.key));
  if (
    popupKey === null &&
    candidate !== undefined &&
    !inboxOpen &&
    !roundResults.pending &&
    otherDialogs === 0
  ) {
    setPopupKey(candidate.key);
  }

  const closePopup = (): void => {
    if (popupKey !== null) {
      const shown = [...poppedKeys, popupKey];
      setPoppedKeys(loaded ? keep(shown, waitingKeys) : shown);
    }
    setPopupKey(null);
  };

  const openInbox = useCallback(() => setInboxOpen(true), []);
  // Whatever the inbox showed counts as seen: the answers are read, and no waiting invite pops up.
  const closeInbox = (): void => {
    setInboxOpen(false);
    if (!loaded) return;
    setReadKeys(keep([...readKeys, ...unreadAnswers], answerKeys));
    setPoppedKeys(keep([...poppedKeys, ...waitingKeys], waitingKeys));
  };
  const openRoundResult = (): void => {
    closeInbox();
    roundResults.open();
  };

  const value = useMemo<InboxValue>(() => ({ count, openInbox }), [count, openInbox]);

  return (
    <InboxContext.Provider value={value}>
      {children}
      {inboxOpen && (
        <InboxDialog
          waiting={waiting}
          active={active}
          freshKeys={freshKeys}
          leaveInviterIds={leaveInviterIds}
          roundResult={roundResults.result}
          roundResultUnread={roundResults.pending}
          onOpenRoundResult={openRoundResult}
          onClose={closeInbox}
        />
      )}
      {popup !== null && !inboxOpen && (
        <InvitePopup entry={popup} leaveInviterIds={leaveInviterIds} onClose={closePopup} />
      )}
    </InboxContext.Provider>
  );
}

export function useInbox(): InboxValue {
  const context = useContext(InboxContext);
  if (!context) {
    throw new Error('useInbox must be used within an InboxProvider');
  }
  return context;
}
