import type { Player } from '../../domain/types';
import type { TranslationKey, TranslationParams } from '../../i18n/translate';
import type { TaskListFocus } from '../tasks';

type Translate = (key: TranslationKey, params?: TranslationParams) => string;

/**
 * Something waiting on the player that is not an invite: what it is, why, and where to see to it,
 * either the players or the task list filtered to the round it is about.
 */
export interface ReminderItem {
  readonly key: string;
  readonly title: string;
  readonly detail: string;
  readonly action: { readonly label: string; readonly opens: TaskListFocus | 'players' };
}

export interface ReminderSources {
  /** The player's character; none means nothing to remind them of. */
  readonly myPlayer: Player | null;
  /** Whether the player holds a reservation for the next round, their own or an accepted pair. */
  readonly hasReservation: boolean;
  /** Whether the organizer has opened any category for the current round. */
  readonly currentRoundOpen: boolean;
  /** Whether the organizer has opened any category for the next round. */
  readonly nextRoundOpen: boolean;
  /** Characters waiting for approval; filled for admins only. */
  readonly pendingNames: readonly string[];
}

/**
 * The reminders in "Čeká na tebe" (spec 7): no task while the current round has a category open, no
 * reservation while the next round has one, and for admins the characters awaiting approval. A
 * round with nothing open has nothing to pick, so it reminds of nothing. They show for as long as
 * they hold, with no read state of their own.
 */
export function reminderItems(sources: ReminderSources, t: Translate): ReminderItem[] {
  const items: ReminderItem[] = [];
  const { myPlayer } = sources;
  if (myPlayer?.status === 'approved') {
    if (sources.currentRoundOpen && myPlayer.activeTask === null) {
      items.push({
        key: 'noTask',
        title: t('inbox.noTask'),
        detail: t('inbox.noTaskText'),
        action: { label: t('inbox.pickTask'), opens: 'currentRound' },
      });
    }
    if (sources.nextRoundOpen && !sources.hasReservation) {
      items.push({
        key: 'noReservation',
        title: t('inbox.noReservation'),
        detail: t('inbox.noReservationText'),
        action: { label: t('inbox.reserve'), opens: 'nextRound' },
      });
    }
  }
  if (sources.pendingNames.length > 0) {
    items.push({
      key: 'approvals',
      title: t('inbox.approvals', { names: sources.pendingNames.join(', ') }),
      detail: t('inbox.approvalsText'),
      action: { label: t('profile.goToPlayers'), opens: 'players' },
    });
  }
  return items;
}
