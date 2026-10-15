import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

import { usePersistentState } from '../../platform/storage/usePersistentState';
import { useOpenDialogCount } from '../../ui/openDialogs';
import { useRoundResults } from '../rounds';
import { useMyPlayer, useSession } from '../session';
import { focusTaskList, type TaskListFocus } from '../tasks';

import { InboxDialog } from './InboxDialog';
import { answerKey } from './inviteEntries';
import { InvitePopup } from './InvitePopup';
import type { NoticeItem } from './noticeItems';
import type { ReminderItem } from './reminderItems';
import { useInboxModel } from './useInboxModel';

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
 * The player's inbox for the whole game shell (spec 7): the reminders and pair invites waiting on
 * them, the invites still in play, and the notices. A new invite opens on its own once, as soon as no
 * other dialog is open and the round's results have had their turn; everything else waits behind the
 * bell. What this device has read and which invites it has already shown are kept per group and
 * character; the round's results keep their own seen state.
 */
export function InboxProvider({ children }: { children: ReactNode }) {
  const { turnus } = useSession();
  const myPlayer = useMyPlayer();
  const roundResults = useRoundResults();
  const otherDialogs = useOpenDialogCount();
  const navigate = useNavigate();
  const model = useInboxModel();

  const scope = `${turnus?.id ?? ''}.${myPlayer?.id ?? ''}`;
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

  const { entries, waiting, active, reminders, notices, answerKeys, loaded } = model;
  const waitingKeys = waiting.map((entry) => entry.key);
  // A partner's answer to the player's own invite is news until this device has shown it.
  const answeredAnew = active.filter((entry) => {
    const key = answerKey(entry);
    return key !== null && !readKeys.includes(key);
  });
  const freshKeys = new Set(answeredAnew.map((entry) => entry.key));
  // The round's results count as read once seen; every other notice once the inbox has shown it.
  const isUnread = (notice: NoticeItem): boolean =>
    notice.opens === 'results' ? roundResults.pending : !readKeys.includes(notice.key);
  // A notice from a round already evaluated shows only until read; its results then stand for it.
  const shown = notices.filter((notice) => !notice.past || isUnread(notice));
  const deviceNoticeKeys = notices
    .filter((notice) => notice.opens !== 'results')
    .map((notice) => notice.key);
  const count =
    reminders.length +
    waiting.length +
    answeredAnew.length +
    notices.filter((notice) => isUnread(notice)).length;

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
  // Whatever the inbox showed counts as seen: answers and notices are read, and no waiting invite
  // pops up any more.
  const closeInbox = (): void => {
    setInboxOpen(false);
    if (!loaded) return;
    const live = [...answerKeys, ...deviceNoticeKeys];
    setReadKeys(keep([...readKeys, ...live], live));
    setPoppedKeys(keep([...poppedKeys, ...waitingKeys], waitingKeys));
  };
  // The task list opens on what the player can take in the round the notice or reminder is about.
  const showTasks = (focus: TaskListFocus): void => {
    focusTaskList(focus);
    void navigate('/tasks');
  };
  const openNotice = (notice: NoticeItem): void => {
    closeInbox();
    if (notice.opens === 'results') roundResults.open();
    else if (notice.opens !== null) showTasks(notice.opens);
  };
  const followReminder = (reminder: ReminderItem): void => {
    closeInbox();
    if (reminder.action.opens === 'players') void navigate('/players');
    else showTasks(reminder.action.opens);
  };

  const value = useMemo<InboxValue>(() => ({ count, openInbox }), [count, openInbox]);

  return (
    <InboxContext.Provider value={value}>
      {children}
      {inboxOpen && (
        <InboxDialog
          reminders={reminders}
          waiting={waiting}
          active={active}
          freshKeys={freshKeys}
          leaveInviterIds={model.leaveInviterIds}
          notices={shown}
          isUnread={isUnread}
          onReminder={followReminder}
          onNotice={openNotice}
          onClose={closeInbox}
        />
      )}
      {popup !== null && !inboxOpen && (
        <InvitePopup entry={popup} leaveInviterIds={model.leaveInviterIds} onClose={closePopup} />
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
