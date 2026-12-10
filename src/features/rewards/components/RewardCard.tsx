import { memo } from 'react';

import type { Reward } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { categoryLabel } from '../../../lib/category';
import { Chip } from '../../../ui/Chip';
import { CoinAmount } from '../../../ui/CoinAmount';
import { ListCard } from '../../../ui/ListCard';

/**
 * A reward card (spec 9.3): name, the starting price top right; form chip, interest count and my-bid
 * marker, and the description below. A tap offers what can be done with it (spec 8). An inactive
 * reward reaches only an admin's list, greyed out with an "inactive" chip, so it can be reopened and
 * reactivated.
 */
export const RewardCard = memo(function RewardCard({
  reward,
  reserved = false,
  interested = 0,
  onOpen,
}: {
  reward: Reward;
  reserved?: boolean;
  interested?: number;
  /** Called with the reward's id, so the list can pass one stable callback to every card. */
  onOpen: (rewardId: string) => void;
}) {
  const { t, locale } = useTranslation();
  return (
    <ListCard
      onClick={() => onOpen(reward.id)}
      title={localize(reward.name, locale)}
      muted={!reward.active}
      topRight={<CoinAmount amount={reward.price} />}
      chips={
        <>
          {!reward.active && <Chip>{t('common.inactive')}</Chip>}
          <Chip
            tone={
              reward.form === 'reward'
                ? 'success'
                : reward.form === 'punish_all'
                  ? 'danger'
                  : 'warning'
            }
          >
            {t(`rewards.forms.${reward.form}`)}
          </Chip>
          {reward.categories.map((category) => (
            <Chip key={category.cs}>{categoryLabel(localize(category, locale))}</Chip>
          ))}
          {reserved && <Chip tone="success">{t('rewards.reservedChip')}</Chip>}
          {interested > 0 && (
            <Chip tone="warning">
              {interested > 1
                ? t('rewards.hasInterestCount', { count: interested })
                : t('rewards.hasInterest')}
            </Chip>
          )}
        </>
      }
      description={localize(reward.description, locale)}
    />
  );
});
