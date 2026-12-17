import { type ReactNode } from 'react';

import type { Player } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { ActionSheet } from '../../../ui/ActionSheet';
import { CardLayout } from '../../../ui/CardLayout';
import { CoinAmount } from '../../../ui/CoinAmount';
import { useOpenScreen } from '../../session';
import { playerActions } from '../playerActions';

/**
 * A tap on a player's card: the card's head (name, chips, coins) and what the viewer may do with the
 * character (`playerActions`), each on a screen of its own.
 */
export function PlayerActionsSheet({
  player,
  chips,
  mine,
  isAdmin,
  publicProfiles,
  onClose,
}: {
  player: Player;
  chips: ReactNode;
  mine: boolean;
  isAdmin: boolean;
  publicProfiles: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const actions = playerActions(player, { mine, isAdmin, publicProfiles }).map((action) => ({
    id: action.id,
    icon: action.icon,
    label: t(action.label),
    onSelect: () => openScreen(action.path),
  }));
  return (
    <ActionSheet
      ariaLabel={player.name}
      header={
        <CardLayout
          title={player.name}
          topRight={<CoinAmount amount={player.coins} />}
          chips={chips}
        />
      }
      actions={actions}
      onClose={onClose}
    />
  );
}
