import { createContext, useContext, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

import type { PlayerId } from '../../domain/ids';
import { usePersistentState } from '../../platform/storage/usePersistentState';
import { useOpenDialogCount } from '../../ui/openDialogs';
import { usePolls } from '../polls';
import { useRoundResults } from '../rounds';
import { useMyPlayer, useSession } from '../session';
import { focusTaskList } from '../tasks';

import type { InviteEntry } from './inviteEntries';
import { InvitePopup } from './InvitePopup';
import type { ReminderItem } from './reminderItems';
import { useInboxModel } from './useInboxModel';

interface InboxValue {
  /** Everything waiting on the player: the number on the board's tab. */
  readonly count: number;
  /** Pair invites waiting on the player's answer. */
  readonly waiting: readonly InviteEntry[];
  /** The player's other invites still in play: sent ones and accepted ones. */
  readonly active: readonly InviteEntry[];
  readonly leaveInviterIds: readonly PlayerId[];
  /** The reminders that hold and the player has not hidden. */
  readonly reminders: readonly ReminderItem[];
  readonly hide: (reminder: ReminderItem) => void;
  readonly follow: (reminder: ReminderItem) => void;
}

const InboxContext = createContext<InboxValue | null>(null);

/** The stored keys still worth keeping, so the lists never outgrow what is live. */
function keep(keys: readonly string[], live: readonly string[]): string[] {
  return [...new Set(keys)].filter((key) => live.includes(key));
}

/**
 * What waits on the player, for the whole game shell (spec 7): the pair invites to answer, the
 * reminders, and the last round's results until the player accepts them. The board lists it all
 * under "Čeká na tebe" and its tab counts it. A reminder goes once the player hides it or it no
 * longer holds; an invite once answered. A new invite also opens on its own once, as soon as no
 * other dialog is open and the round's results have had their turn. What this device has hidden
 * and which invites it has already shown are kept per group and character.
 */
export function InboxProvider({ children }: { children: ReactNode }) {
  const { turnus } = useSession();
  const myPlayer = useMyPlayer();
  const roundResults = useRoundResults();
  const { openPoll } = usePolls();
  const otherDialogs = useOpenDialogCount();
  const navigate = useNavigate();
  const model = useInboxModel();

  const scope = `${turnus?.id ?? ''}.${myPlayer?.id ?? ''}`;
  const [hiddenKeys, setHiddenKeys] = usePersistentState<readonly string[]>(
    `kwest.inbox.hidden.${scope}`,
    [],
  );
  const [poppedKeys, setPoppedKeys] = usePersistentState<readonly string[]>(
    `kwest.inbox.popped.${scope}`,
    [],
  );
  const [popupKey, setPopupKey] = useState<string | null>(null);

  const { entries, waiting, active, leaveInviterIds, loaded } = model;
  const waitingKeys = waiting.map((entry) => entry.key);
  const reminders = model.reminders.filter((reminder) => !hiddenKeys.includes(reminder.key));
  const resultWaiting = roundResults.result !== null && !roundResults.accepted;
  const count = waiting.length + reminders.length + (resultWaiting ? 1 : 0);

  // A new invite opens once on its own, after the round's results and never over another dialog. One
  // whose sender called it off while it was open just closes.
  const popup =
    popupKey !== null ? (entries.find((entry) => entry.key === popupKey) ?? null) : null;
  if (popupKey !== null && popup === null) setPopupKey(null);
  const candidate = waiting.find((entry) => !poppedKeys.includes(entry.key));
  if (popupKey === null && candidate !== undefined && !roundResults.pending && otherDialogs === 0) {
    setPopupKey(candidate.key);
  }

  const closePopup = (): void => {
    if (popupKey !== null) {
      const shown = [...poppedKeys, popupKey];
      setPoppedKeys(loaded ? keep(shown, waitingKeys) : shown);
    }
    setPopupKey(null);
  };

  const liveReminderKeys = model.reminders.map((reminder) => reminder.key);
  // Rebuilt every render on purpose: the lists it carries are, too.
  const value: InboxValue = {
    count,
    waiting,
    active,
    leaveInviterIds,
    reminders,
    hide: (reminder) => {
      const hidden = [...hiddenKeys, reminder.key];
      setHiddenKeys(loaded ? keep(hidden, liveReminderKeys) : hidden);
    },
    // The task list opens on what the player can take in the round the reminder is about; a poll
    // opens on its own over the board.
    follow: (reminder) => {
      const target = reminder.action.opens;
      if (typeof target === 'object') {
        openPoll(target.poll);
      } else if (target === 'players') {
        void navigate('/players');
      } else {
        focusTaskList(target);
        void navigate('/tasks');
      }
    },
  };

  return (
    <InboxContext.Provider value={value}>
      {children}
      {popup !== null && (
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
