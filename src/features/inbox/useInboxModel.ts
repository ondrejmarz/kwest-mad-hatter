import { useEffect, useMemo, useState } from 'react';

import { db } from '../../data/firebase';
import { subscribePlayerLedger } from '../../data/repositories/ledger';
import { subscribeMyNotices } from '../../data/repositories/notices';
import { subscribePunishTargetCounts } from '../../data/repositories/rewardBids';
import type { LedgerEntryDoc } from '../../data/schemas/ledger';
import type { NoticeDoc } from '../../data/schemas/notice';
import type { PunishTargetCounts } from '../../data/schemas/rewardBid';
import type { Subscription } from '../../data/subscriptions';
import type { PlayerId, TaskId } from '../../domain/ids';
import type { LocalizedText, Task } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { localize } from '../../i18n/localize';
import { categoryLabel } from '../../lib/category';
import { byName } from '../../lib/collator';
import { TYPE_OPTIONS } from '../../lib/group';
import { useRoundResults } from '../rounds';
import {
  useCatalogTasks,
  useMyInvites,
  useMyPlayer,
  useMyReservation,
  usePlayers,
  useSession,
  useTaskClaims,
  useTurnus,
} from '../session';

import {
  acceptedInviterIds,
  answerKey,
  type InviteEntry,
  inviteEntries,
  sortInvites,
} from './inviteEntries';
import { type NoticeItem, noticeItems } from './noticeItems';
import { type ReminderItem, reminderItems } from './reminderItems';

export interface InboxModel {
  /** Every invite the player is part of, the declined ones included (a pop-up may still show one). */
  readonly entries: readonly InviteEntry[];
  readonly waiting: readonly InviteEntry[];
  readonly active: readonly InviteEntry[];
  readonly leaveInviterIds: readonly PlayerId[];
  readonly reminders: readonly ReminderItem[];
  readonly notices: readonly NoticeItem[];
  /** The read-state keys of the partner answers to the player's own invites. */
  readonly answerKeys: readonly string[];
  /** False until everything has loaded, so stored state is not pruned against nothing. */
  readonly loaded: boolean;
}

const LOADING = { status: 'loading' } as const;
const NONE = { status: 'ready', data: [], fromCache: false } as const;
const NO_COUNTS = { status: 'ready', data: null, fromCache: false } as const;

/**
 * Everything the inbox shows (spec 7), gathered from the live state: the invites, the reminders, and
 * the notices built from the player's inbox in the DB, their coin history, the turnus and the public
 * punishment tally.
 */
export function useInboxModel(): InboxModel {
  const { t, locale } = useTranslation();
  const { turnus, role } = useSession();
  const myPlayer = useMyPlayer();
  const turnusState = useTurnus();
  const playersState = usePlayers();
  const tasksState = useCatalogTasks();
  const invitesState = useMyInvites();
  const mineState = useMyReservation();
  const claimsState = useTaskClaims();
  const { result: roundResult } = useRoundResults();

  const turnusId = turnus?.id ?? null;
  const myPlayerId = myPlayer?.id ?? null;
  const current = turnusState.status === 'ready' ? turnusState.data : null;
  const currentDay = current?.currentDay ?? null;

  // The player's own feeds, empty without a character.
  const [notices, setNotices] = useState<Subscription<readonly NoticeDoc[]>>(LOADING);
  const [ledger, setLedger] = useState<Subscription<readonly LedgerEntryDoc[]>>(LOADING);
  const [targets, setTargets] = useState<Subscription<PunishTargetCounts | null>>(LOADING);
  useEffect(() => {
    if (turnusId === null || myPlayerId === null || currentDay === null) {
      setNotices(NONE);
      return;
    }
    return subscribeMyNotices(db, turnusId, myPlayerId, currentDay - 1, setNotices);
  }, [turnusId, myPlayerId, currentDay]);
  useEffect(() => {
    if (turnusId === null || myPlayerId === null) {
      setLedger(NONE);
      return;
    }
    return subscribePlayerLedger(db, turnusId, myPlayerId, setLedger);
  }, [turnusId, myPlayerId]);
  useEffect(() => {
    if (turnusId === null || currentDay === null) {
      setTargets(NO_COUNTS);
      return;
    }
    return subscribePunishTargetCounts(db, turnusId, currentDay, setTargets);
  }, [turnusId, currentDay]);

  const tasks = useMemo(() => (tasksState.status === 'ready' ? tasksState.data : []), [tasksState]);
  const entries = useMemo(() => {
    if (myPlayerId === null || currentDay === null) return [];
    if (invitesState.status !== 'ready' || mineState.status !== 'ready') return [];
    if (claimsState.status !== 'ready') return [];
    return inviteEntries({
      myPlayerId,
      currentDay,
      mine: mineState.data,
      received: invitesState.data,
      claims: claimsState.data,
      tasksById: new Map<TaskId, Task>(tasks.map((task) => [task.id, task])),
    });
  }, [myPlayerId, currentDay, invitesState, mineState, claimsState, tasks]);
  const { waiting, active } = sortInvites(entries);

  const received = invitesState.status === 'ready' ? invitesState.data : [];
  const players = playersState.status === 'ready' ? playersState.data : [];
  const reminders = reminderItems(
    {
      myPlayer,
      hasReservation:
        (mineState.status === 'ready' && mineState.data !== null) ||
        received.some(
          (invite) => myPlayerId !== null && invite.responses[myPlayerId] === 'accepted',
        ),
      currentRoundOpen: (current?.currentDayCategories.length ?? 0) > 0,
      nextRoundOpen: (current?.nextDayCategories.length ?? 0) > 0,
      pendingNames:
        role === 'admin'
          ? players
              .filter((player) => player.status === 'pending')
              .sort(byName((player) => player.name))
              .map((player) => player.name)
          : [],
    },
    t,
  );

  // A category key reads as its type's name, or as the catalog category it identifies.
  const categories = new Map<string, LocalizedText>(
    tasks.flatMap((task) => task.categories.map((category) => [category.cs, category] as const)),
  );
  const labelOf = (key: string): string => {
    const type = TYPE_OPTIONS.find((option) => option.key === key);
    if (type !== undefined) return t(`tasks.${type.labelKey}`);
    const category = categories.get(key);
    return categoryLabel(category !== undefined ? localize(category, locale) : key);
  };
  const noticeList =
    currentDay === null
      ? []
      : noticeItems(
          {
            currentDay,
            pairNotices: notices.status === 'ready' ? notices.data : [],
            ledger: ledger.status === 'ready' ? ledger.data : [],
            nextRoundCategories: current?.nextDayCategories ?? [],
            categoryLabel: labelOf,
            targetCount:
              targets.status === 'ready' && myPlayerId !== null
                ? (targets.data?.counts[myPlayerId] ?? 0)
                : 0,
            roundResult,
          },
          t,
          locale,
        );

  return {
    entries,
    waiting,
    active,
    leaveInviterIds: acceptedInviterIds(entries),
    reminders,
    notices: noticeList,
    answerKeys: active.flatMap((entry) => answerKey(entry) ?? []),
    loaded: [invitesState, mineState, claimsState, notices, ledger, targets].every(
      (state) => state.status === 'ready',
    ),
  };
}
