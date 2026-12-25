import type { PollId } from '../../domain/ids';
import type { Player } from '../../domain/types';
import type { TranslationKey, TranslationParams } from '../../i18n/translate';
import type { TaskListFocus } from '../tasks';

type Translate = (key: TranslationKey, params?: TranslationParams) => string;

/**
 * Where a reminder leads: the task list for one round, the players, one poll, or a list as it is,
 * the tasks or the rewards, where the proposals are.
 */
export type InboxTarget =
  TaskListFocus | 'players' | { readonly poll: PollId } | { readonly list: 'tasks' | 'rewards' };

/**
 * Something waiting on the player that is not an invite: what it is, why, and where to see to it,
 * the players, the task list filtered to the round it is about, or a poll to vote in. The key is
 * what the player hides it by, so it names the round, the poll or the people it is about: the same
 * reminder for a new round or a new reason shows again.
 */
export interface ReminderItem {
  readonly key: string;
  /**
   * The key without the reason, hidden along with it: once the notice behind a reason is deleted,
   * the same reminder must not come back bare. The key itself where there is no reason.
   */
  readonly baseKey: string;
  /** The notice in the player's inbox behind it, deleted once the player is done with it. */
  readonly noticeId: string | null;
  readonly title: string;
  readonly detail: string;
  readonly action: { readonly label: string; readonly opens: InboxTarget };
}

/** A proposal of the player's that an organizer decided (spec 5), its item's name as shown. */
export interface DecidedProposal {
  readonly id: string;
  readonly approved: boolean;
  readonly itemKind: 'task' | 'reward';
  readonly name: string;
  readonly reason: string;
  readonly coins: number;
}

/** Why the player is left without a task or a reservation: their pair ended, or was turned down. */
export interface ReminderReason {
  /** Stable while the reason holds, so hiding the reminder hides it for this reason only. */
  readonly key: string;
  readonly text: string;
  /** The notice the reason comes from, when it comes from one. */
  readonly noticeId: string | null;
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
  /** The proposals waiting on a decision, task ones first; filled for admins only. */
  readonly waitingProposals: readonly { readonly id: string; readonly kind: 'task' | 'reward' }[];
  /** The player's proposals an organizer decided, from the notices still in their inbox. */
  readonly decidedProposals: readonly DecidedProposal[];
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
 * ended or was turned down), a running poll the player has not voted in, the player's proposals an
 * organizer decided (spec 5), and for admins the characters awaiting approval and the proposals
 * waiting on them. A round with nothing open has nothing to pick, so it reminds of nothing. They
 * show for as long as they hold, unless the player hides them.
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
        baseKey: `noTask:${currentDay}`,
        noticeId: sources.noTaskReason?.noticeId ?? null,
        title: t('inbox.noTask'),
        detail: sources.noTaskReason?.text ?? t('inbox.noTaskText'),
        action: { label: t('inbox.pickTask'), opens: 'currentRound' },
      });
    }
    if (sources.nextRoundOpen && !sources.hasReservation) {
      items.push({
        key: keyOf(`noReservation:${currentDay + 1}`, sources.noReservationReason),
        baseKey: `noReservation:${currentDay + 1}`,
        noticeId: sources.noReservationReason?.noticeId ?? null,
        title: t('inbox.noReservation'),
        detail: sources.noReservationReason?.text ?? t('inbox.noReservationText'),
        action: { label: t('inbox.reserve'), opens: 'nextRound' },
      });
    }
    for (const poll of sources.pollsToVote) {
      items.push({
        key: `poll:${poll.id}`,
        baseKey: `poll:${poll.id}`,
        noticeId: null,
        title: t('inbox.pollWaiting', { title: poll.title }),
        detail:
          poll.until !== null ? t('polls.until', { date: poll.until }) : t('polls.noDeadline'),
        action: { label: t('polls.vote'), opens: { poll: poll.id } },
      });
    }
  }
  for (const decided of sources.decidedProposals) {
    items.push({
      key: `proposal:${decided.id}`,
      baseKey: `proposal:${decided.id}`,
      noticeId: decided.id,
      title: t(decided.approved ? 'inbox.proposalApproved' : 'inbox.proposalRejected', {
        name: decided.name,
      }),
      detail: decided.approved
        ? decided.coins > 0
          ? t('inbox.proposalApprovedCoins', { coins: decided.coins })
          : t('inbox.proposalApprovedText')
        : t('inbox.proposalRejectedText', { reason: decided.reason }),
      action: {
        label: t(decided.itemKind === 'task' ? 'inbox.showTasks' : 'inbox.showRewards'),
        opens: { list: decided.itemKind === 'task' ? 'tasks' : 'rewards' },
      },
    });
  }
  if (sources.pendingNames.length > 0) {
    items.push({
      key: `approvals:${sources.pendingNames.join(',')}`,
      baseKey: `approvals:${sources.pendingNames.join(',')}`,
      noticeId: null,
      title: t('inbox.approvals', { names: sources.pendingNames.join(', ') }),
      detail: t('inbox.approvalsText'),
      action: { label: t('inbox.showPlayers'), opens: 'players' },
    });
  }
  const proposals = sources.waitingProposals;
  if (proposals.length > 0) {
    items.push({
      key: `proposals:${proposals.map((proposal) => proposal.id).join(',')}`,
      baseKey: `proposals:${proposals.map((proposal) => proposal.id).join(',')}`,
      noticeId: null,
      title: t('inbox.proposals', { count: proposals.length }),
      detail: t('inbox.proposalsText'),
      action: {
        label: t('inbox.showProposals'),
        opens: {
          list: proposals.some((proposal) => proposal.kind === 'task') ? 'tasks' : 'rewards',
        },
      },
    });
  }
  return items;
}
