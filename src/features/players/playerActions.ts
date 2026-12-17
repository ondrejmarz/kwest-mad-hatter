import type { Player } from '../../domain/types';
import type { TranslationKey } from '../../i18n/translate';
import type { IconName } from '../../ui/Icon';

export interface PlayerAction {
  readonly id: 'claim' | 'coins' | 'history' | 'rename' | 'access';
  readonly icon: IconName;
  readonly label: TranslationKey;
  /** The screen the action opens. */
  readonly path: string;
}

/**
 * What a tap on a player's card offers the viewer, in this order: taking the character over with its
 * PIN (anyone's but the own), the organizer's coins, the coin history (the organizer's, the own, or
 * anyone's while public profiles are on), the organizer's rename and, for an approved character, its
 * access. A new action is one more entry here and one more screen.
 */
export function playerActions(
  player: Pick<Player, 'id' | 'status'>,
  viewer: { readonly mine: boolean; readonly isAdmin: boolean; readonly publicProfiles: boolean },
): readonly PlayerAction[] {
  const at = (screen: string): string => `/players/${player.id}/${screen}`;
  const approved = player.status === 'approved';
  const actions: (PlayerAction | false)[] = [
    !viewer.mine &&
      approved && { id: 'claim', icon: 'login', label: 'playerActions.claim', path: at('claim') },
    viewer.isAdmin && {
      id: 'coins',
      icon: 'coins',
      label: 'playerActions.coins',
      path: at('coins'),
    },
    (viewer.isAdmin || viewer.mine || viewer.publicProfiles) && {
      id: 'history',
      icon: 'history',
      label: 'playerActions.history',
      path: at('history'),
    },
    viewer.isAdmin && {
      id: 'rename',
      icon: 'pencil',
      label: 'playerActions.rename',
      path: at('rename'),
    },
    viewer.isAdmin &&
      approved && { id: 'access', icon: 'key', label: 'playerActions.access', path: at('access') },
  ];
  return actions.filter((action): action is PlayerAction => action !== false);
}
