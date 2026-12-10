import type { Reward } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { categoryLabel } from '../../../lib/category';
import { CardLayout } from '../../../ui/CardLayout';
import { Chip } from '../../../ui/Chip';
import { CoinAmount } from '../../../ui/CoinAmount';

/**
 * A reward in full (spec 9.3), on its actions and its bid screen: the same layout as the list card,
 * the starting price top right, the form and categories, the whole description, and how many players
 * bid on it this round (a count only, spec 8).
 */
export function RewardHeader({ reward, interested }: { reward: Reward; interested: number }) {
  const { t, locale } = useTranslation();
  return (
    <>
      <CardLayout
        title={localize(reward.name, locale)}
        topRight={<CoinAmount amount={reward.price} />}
        chips={
          <>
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
          </>
        }
        {...(reward.description.cs !== ''
          ? { description: localize(reward.description, locale) }
          : {})}
        clampDescription={false}
      />
      <p className="mt-2 text-sm text-content-muted">
        {t('rewards.interest', { count: interested })}
      </p>
    </>
  );
}
