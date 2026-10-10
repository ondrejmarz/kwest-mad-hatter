import type { Player } from '../../domain/types';
import type { TranslationKey, TranslationParams } from '../../i18n/translate';

type Translate = (key: TranslationKey, params?: TranslationParams) => string;

/** Something waiting on the player that is not an invite: what it is, why, and where to see to it. */
export interface ReminderItem {
  readonly key: string;
  readonly title: string;
  readonly detail: string;
  readonly action: { readonly label: string; readonly to: '/tasks' | '/players' };
}

export interface ReminderSources {
  /** The player's character; none means nothing to remind them of. */
  readonly myPlayer: Player | null;
  /** Whether the player holds a reservation for the next round, their own or an accepted pair. */
  readonly hasReservation: boolean;
  /** Whether the organizer has opened any category for the next round. */
  readonly nextRoundOpen: boolean;
  /** Characters waiting for approval; filled for admins only. */
  readonly pendingNames: readonly string[];
}

/**
 * The reminders in "Čeká na tebe" (spec 7): no task in the current round, no reservation while the
 * next round's categories are open, and for admins the characters awaiting approval. They show for
 * as long as they hold, with no read state of their own.
 */
export function reminderItems(sources: ReminderSources, t: Translate): ReminderItem[] {
  const items: ReminderItem[] = [];
  const { myPlayer } = sources;
  if (myPlayer?.status === 'approved') {
    if (myPlayer.activeTask === null) {
      items.push({
        key: 'noTask',
        title: t('inbox.noTask'),
        detail: t('inbox.noTaskText'),
        action: { label: t('inbox.pickTask'), to: '/tasks' },
      });
    }
    if (sources.nextRoundOpen && !sources.hasReservation) {
      items.push({
        key: 'noReservation',
        title: t('inbox.noReservation'),
        detail: t('inbox.noReservationText'),
        action: { label: t('inbox.reserve'), to: '/tasks' },
      });
    }
  }
  if (sources.pendingNames.length > 0) {
    items.push({
      key: 'approvals',
      title: t('inbox.approvals', { names: sources.pendingNames.join(', ') }),
      detail: t('inbox.approvalsText'),
      action: { label: t('profile.goToPlayers'), to: '/players' },
    });
  }
  return items;
}
