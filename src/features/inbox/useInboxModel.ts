import { useEffect, useMemo, useState } from 'react';

import { db } from '../../data/firebase';
import { subscribeMyNotices } from '../../data/repositories/notices';
import type { NoticeDoc } from '../../data/schemas/notice';
import type { Subscription } from '../../data/subscriptions';
import type { PlayerId, TaskId } from '../../domain/ids';
import { sortPolls } from '../../domain/poll';
import type { Task } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { localize } from '../../i18n/localize';
import { byName } from '../../lib/collator';
import { formatPollDate, usePolls } from '../polls';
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

import { acceptedInviterIds, type InviteEntry, inviteEntries, sortInvites } from './inviteEntries';
import { type ReminderItem, type ReminderReason, reminderItems } from './reminderItems';

export interface InboxModel {
  /** Every invite the player is part of, the declined ones included (a pop-up may still show one). */
  readonly entries: readonly InviteEntry[];
  readonly waiting: readonly InviteEntry[];
  readonly active: readonly InviteEntry[];
  readonly leaveInviterIds: readonly PlayerId[];
  /** Every reminder that holds, hidden ones included. */
  readonly reminders: readonly ReminderItem[];
  /** False until everything has loaded, so stored state is not pruned against nothing. */
  readonly loaded: boolean;
}

const LOADING = { status: 'loading' } as const;
const NONE = { status: 'ready', data: [], fromCache: false } as const;

/**
 * What waits on the player (spec 7), gathered from the live state: the pair invites, and the
 * reminders with their reasons, taken from the pair notices in the player's inbox in the DB and from
 * the partner's answers to the player's own invites.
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
  const polls = usePolls();

  const turnusId = turnus?.id ?? null;
  const myPlayerId = myPlayer?.id ?? null;
  const current = turnusState.status === 'ready' ? turnusState.data : null;
  const currentDay = current?.currentDay ?? null;

  // The notices the other side's commit left when it ended a pair; empty without a character.
  const [notices, setNotices] = useState<Subscription<readonly NoticeDoc[]>>(LOADING);
  useEffect(() => {
    if (turnusId === null || myPlayerId === null || currentDay === null) {
      setNotices(NONE);
      return;
    }
    return subscribeMyNotices(db, turnusId, myPlayerId, currentDay - 1, setNotices);
  }, [turnusId, myPlayerId, currentDay]);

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

  // The running polls the character has yet to vote in.
  const pollsToVote =
    polls.loaded && myPlayer?.status === 'approved'
      ? sortPolls(polls.polls, polls.now)
          .open.filter((poll) => !polls.myBallots.has(poll.id))
          .map((poll) => ({
            id: poll.id,
            title: poll.title,
            until: poll.deadline !== null ? formatPollDate(poll.deadline, locale) : null,
          }))
      : [];

  const players = playersState.status === 'ready' ? playersState.data : [];
  const nameOf = (id: PlayerId): string => players.find((p) => p.id === id)?.name ?? '?';

  // Why the player is left without a task or a reservation: an invite of theirs the partner turned
  // down, or else the latest notice of a pair the other side ended this round.
  const reasonFor = (
    kind: InviteEntry['kind'],
    round: NoticeDoc['round'],
  ): ReminderReason | null => {
    const declined = active.find(
      (entry) => entry.kind === kind && entry.role === 'sent' && entry.answer === 'declined',
    );
    if (declined !== undefined) {
      return {
        key: `d:${declined.key}`,
        text: t('inbox.declinedText', {
          name: nameOf(declined.inviteeId),
          task: declined.taskName !== null ? localize(declined.taskName, locale) : '',
        }),
      };
    }
    const latest = (notices.status === 'ready' ? notices.data : [])
      .filter((notice) => notice.round === round && notice.day === currentDay)
      .sort((a, b) => b.createdAt - a.createdAt)[0];
    if (latest === undefined) return null;
    return {
      key: `n:${latest.id}`,
      text: t(`inbox.${latest.kind}Text`, {
        name: latest.fromName,
        task: localize(latest.taskName, locale),
      }),
    };
  };

  const mine = mineState.status === 'ready' ? mineState.data : null;
  const received = invitesState.status === 'ready' ? invitesState.data : [];
  // A pair the partner turned down is no reservation: it expires at evaluation.
  const turnedDown =
    mine !== null &&
    mine.invitees[0] !== undefined &&
    mine.responses[mine.invitees[0]] === 'declined';
  const reminders =
    currentDay === null
      ? []
      : reminderItems(
          {
            myPlayer,
            currentDay,
            hasReservation:
              (mine !== null && !turnedDown) ||
              received.some(
                (invite) => myPlayerId !== null && invite.responses[myPlayerId] === 'accepted',
              ),
            currentRoundOpen: (current?.currentDayCategories.length ?? 0) > 0,
            nextRoundOpen: (current?.nextDayCategories.length ?? 0) > 0,
            noTaskReason: reasonFor('today', 'current'),
            noReservationReason: reasonFor('reservation', 'next'),
            pendingNames:
              role === 'admin'
                ? players
                    .filter((player) => player.status === 'pending')
                    .sort(byName((player) => player.name))
                    .map((player) => player.name)
                : [],
            pollsToVote,
          },
          t,
        );

  return {
    entries,
    waiting,
    active,
    leaveInviterIds: acceptedInviterIds(entries),
    reminders,
    loaded:
      polls.loaded &&
      [invitesState, mineState, claimsState, notices].every((state) => state.status === 'ready'),
  };
}
