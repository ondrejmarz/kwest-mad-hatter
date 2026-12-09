import type { PollId } from '../../domain/ids';
import type { Player } from '../../domain/types';
import type { TranslationKey, TranslationParams } from '../../i18n/translate';
import type { TaskListFocus } from '../tasks';

type Translate = (key: TranslationKey, params?: TranslationParams) => string;

/** Where a reminder leads: the task list for one round, the players, or one poll. */
export type InboxTarget = TaskListFocus | 'players' | { readonly poll: PollId };

/**
 * Something waiting on the player that is not an invite: what it is, why, and where to see to it,
 * the players, the task list filtered to the round it is about, or a poll to vote in. The key is
 * what the player hides it by, so it names the round, the poll or the people it is about: the same
 * reminder for a new round or a new reason shows again.
 */
export interface ReminderItem {
  readonly key: string;
  readonly title: string;
  readonly detail: string;
  readonly action: { readonly label: string; readonly opens: InboxTarget };
}

/** Why the player is left without a task or a reservation: their pair ended, or was turned down. */
export interface ReminderReason {
  /** Stable while the reason holds, so hiding the reminder hides it for this reason only. */
  readonly key: string;
  readonly text: string;
}

export interface ReminderSources {
  /** The player's character; none means nothing to remind them of. */
  readonly myPlayer: Player | null;
  readonly currentDay: number;
  /** Whether the player holds a reservation for the next round, their own or an accepted pair. */
  readonly hasReservation: boolean;
  /** Whether the organizer has opened any category for the current round. */
  readonly currentRoundOpen: boolean;
  /** Whether the organizer has opened any category for the next round. */
  readonly nextRoundOpen: boolean;
  readonly noTaskReason: ReminderReason | null;
  readonly noReservationReason: ReminderReason | null;
  /** Characters waiting for approval; filled for admins only. */
  readonly pendingNames: readonly string[];
  /** The running polls the player's character has not voted in, with their end as written. */
  readonly pollsToVote: readonly {
    readonly id: PollId;
    readonly title: string;
    readonly until: string | null;
  }[];
}

/**
 * The reminders in "Čeká na tebe" on the board (spec 7): no task while the current round has a
 * category open, no reservation while the next round has one (each with the reason when a pair
 * ended or was turned down), a running poll the player has not voted in, and for admins the
 * characters awaiting approval. A round with nothing open has nothing to pick, so it reminds of
 * nothing. They show for as long as they hold, unless the player hides them.
 */
export function reminderItems(sources: ReminderSources, t: Translate): ReminderItem[] {
  const items: ReminderItem[] = [];
  const { myPlayer, currentDay } = sources;
  const keyOf = (base: string, reason: ReminderReason | null): string =>
    reason !== null ? `${base}:${reason.key}` : base;
  if (myPlayer?.status === 'approved') {
    if (sources.currentRoundOpen && myPlayer.activeTask === null) {
      items.push({
        key: keyOf(`noTask:${currentDay}`, sources.noTaskReason),
        title: t('inbox.noTask'),
        detail: sources.noTaskReason?.text ?? t('inbox.noTaskText'),
        action: { label: t('inbox.pickTask'), opens: 'currentRound' },
      });
    }
    if (sources.nextRoundOpen && !sources.hasReservation) {
      items.push({
        key: keyOf(`noReservation:${currentDay + 1}`, sources.noReservationReason),
        title: t('inbox.noReservation'),
        detail: sources.noReservationReason?.text ?? t('inbox.noReservationText'),
        action: { label: t('inbox.reserve'), opens: 'nextRound' },
      });
    }
    for (const poll of sources.pollsToVote) {
      items.push({
        key: `poll:${poll.id}`,
        title: t('inbox.pollWaiting', { title: poll.title }),
        detail:
          poll.until !== null ? t('polls.until', { date: poll.until }) : t('polls.noDeadline'),
        action: { label: t('polls.vote'), opens: { poll: poll.id } },
      });
    }
  }
  if (sources.pendingNames.length > 0) {
    items.push({
      key: `approvals:${sources.pendingNames.join(',')}`,
      title: t('inbox.approvals', { names: sources.pendingNames.join(', ') }),
      detail: t('inbox.approvalsText'),
      action: { label: t('inbox.showPlayers'), opens: 'players' },
    });
  }
  return items;
}
