import type { Reward, RewardBid, TurnusSettings } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { ActionSheet, type SheetAction } from '../../../ui/ActionSheet';
import { useOpenScreen } from '../../session';
import { bidOptions } from '../bidOptions';

import { RewardHeader } from './RewardHeader';

/**
 * A tap on a reward (spec 8): the reward in full and what the player can do with it, each on a
 * screen of its own: bid on it, or change or withdraw the own bid; an organizer also edits it. When
 * no bid can be placed the sheet says why.
 */
export function RewardActionsSheet({
  reward,
  bid,
  activeBidCount,
  interested,
  settings,
  hasCharacter,
  isAdmin,
  onClose,
}: {
  reward: Reward;
  bid: RewardBid | null;
  activeBidCount: number;
  interested: number;
  settings: TurnusSettings | null;
  hasCharacter: boolean;
  isAdmin: boolean;
  onClose: () => void;
}) {
  const { t, locale } = useTranslation();
  const openScreen = useOpenScreen();
  const options =
    hasCharacter && settings !== null ? bidOptions(reward, bid, activeBidCount, settings) : null;
  const to = (screen: string) => () => openScreen(`/rewards/${reward.id}/${screen}`);

  const actions: SheetAction[] = [];
  if (options !== null && (options.canBid || options.canWithdraw)) {
    actions.push({
      id: 'bid',
      icon: 'gavel',
      label: t(options.mine ? 'rewards.changeBid' : 'rewards.placeBid'),
      onSelect: to('bid'),
    });
  }
  if (isAdmin) {
    actions.push({
      id: 'edit',
      icon: 'pencil',
      label: t('rewards.editTitle'),
      onSelect: to('edit'),
    });
  }

  const notes = [
    options?.mine === true ? t('rewards.bidPlaced', { amount: bid?.amount ?? 0 }) : null,
    options !== null && options.reason !== null
      ? t(options.reason, { max: settings?.maxActiveRewardsPerPlayer ?? 0 })
      : null,
  ].filter((note): note is string => note !== null);

  return (
    <ActionSheet
      ariaLabel={localize(reward.name, locale)}
      header={<RewardHeader reward={reward} interested={interested} />}
      note={notes.length > 0 ? notes.map((note) => <p key={note}>{note}</p>) : undefined}
      actions={actions}
      onClose={onClose}
    />
  );
}
