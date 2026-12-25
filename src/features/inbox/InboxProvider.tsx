import { createContext, useContext, type ReactNode } from 'react';

import { db } from '../../data/firebase';
import { deleteNotice } from '../../data/notices';
import type { PlayerId } from '../../domain/ids';
import { usePersistentState } from '../../platform/storage/usePersistentState';
import { usePolls } from '../polls';
import { useRoundResults } from '../rounds';
import { useMyPlayer, useSession, useTabNavigate } from '../session';
import { focusTaskList } from '../tasks';

import { answerKey, type InviteEntry } from './inviteEntries';
import type { ReminderItem } from './reminderItems';
import { useInboxModel } from './useInboxModel';

interface InboxValue {
  /** Everything waiting on the player: the number on the board's tab. */
  readonly count: number;
  /** Pair invites waiting on the player's answer. */
  readonly waiting: readonly InviteEntry[];
  /** The player's other invites still in play: sent ones and accepted ones. */
  readonly active: readonly InviteEntry[];
  /**
   * The invites the player sent, as "Čeká na tebe" shows them: waiting for the answer, then the
   * answer until the player hides it.
   */
  readonly sent: readonly InviteEntry[];
  readonly hideSent: (entry: InviteEntry) => void;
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
 * invites the player sent with the answer they got, the reminders, and the last round's results
 * until the player accepts them. The board lists it all under "Čeká na tebe" and its tab counts
 * what is news: nothing opens on its own. A reminder goes once the player hides it or it no longer
 * holds; an invite to answer once answered; a sent invite once its answer is hidden. What this
 * device has hidden is kept per group and character.
 */
export function InboxProvider({ children }: { children: ReactNode }) {
  const { turnus } = useSession();
  const myPlayer = useMyPlayer();
  const roundResults = useRoundResults();
  const { openPoll } = usePolls();
  const navigate = useTabNavigate();
  const model = useInboxModel();

  const scope = `${turnus?.id ?? ''}.${myPlayer?.id ?? ''}`;
  const [hiddenKeys, setHiddenKeys] = usePersistentState<readonly string[]>(
    `kwest.inbox.hidden.${scope}`,
    [],
  );

  const { waiting, active, sent, leaveInviterIds, loaded } = model;
  // Hiding stores the bare key too, so a reminder whose notice is gone stays hidden; a new reason
  // makes a new key and shows again.
  const reminders = model.reminders.filter((reminder) => !hiddenKeys.includes(reminder.key));
  // A sent invite shows while it waits and then with its answer, until the player hides that. A
  // turned-down one whose reminder says so (no task, no reservation) is told there only, hidden or
  // not, so hiding the reminder does not bring the card back.
  const sentShown = sent.filter((entry) => {
    const answered = answerKey(entry);
    if (answered === null) return true;
    if (hiddenKeys.includes(answered)) return false;
    return !(
      entry.answer === 'declined' &&
      model.reminders.some((reminder) => reminder.key.endsWith(`:d:${entry.key}`))
    );
  });
  const resultWaiting = roundResults.result !== null && !roundResults.accepted;
  const answers = sentShown.filter((entry) => entry.answer !== undefined).length;
  const count = waiting.length + answers + reminders.length + (resultWaiting ? 1 : 0);

  const liveKeys = [
    ...model.reminders.flatMap((reminder) => [reminder.key, reminder.baseKey]),
    ...sent.flatMap((entry) => answerKey(entry) ?? []),
  ];
  // A notice behind a reminder is deleted once the player is done with it, hiding it or following
  // it, so nothing piles up in the DB (spec 7).
  const clearNotice = (reminder: ReminderItem): void => {
    if (reminder.noticeId === null || turnus === null || myPlayer === null) return;
    void deleteNotice(db, turnus.id, myPlayer.id, reminder.noticeId).catch(() => undefined);
  };
  // Rebuilt every render on purpose: the lists it carries are, too.
  const value: InboxValue = {
    count,
    waiting,
    active,
    sent: sentShown,
    hideSent: (entry) => {
      const key = answerKey(entry);
      if (key === null) return;
      const hidden = [...hiddenKeys, key];
      setHiddenKeys(loaded ? keep(hidden, liveKeys) : hidden);
    },
    leaveInviterIds,
    reminders,
    hide: (reminder) => {
      const hidden = [...hiddenKeys, reminder.key, reminder.baseKey];
      setHiddenKeys(loaded ? keep(hidden, liveKeys) : hidden);
      clearNotice(reminder);
    },
    // The task list opens on what the player can take in the round the reminder is about; a poll
    // opens on its own over the board.
    follow: (reminder) => {
      clearNotice(reminder);
      const target = reminder.action.opens;
      if (typeof target === 'object' && 'list' in target) {
        void navigate(`/${target.list}`);
      } else if (typeof target === 'object') {
        openPoll(target.poll);
      } else if (target === 'players') {
        void navigate('/players');
      } else {
        focusTaskList(target);
        void navigate('/tasks');
      }
    },
  };

  return <InboxContext.Provider value={value}>{children}</InboxContext.Provider>;
}

export function useInbox(): InboxValue {
  const context = useContext(InboxContext);
  if (!context) {
    throw new Error('useInbox must be used within an InboxProvider');
  }
  return context;
}
