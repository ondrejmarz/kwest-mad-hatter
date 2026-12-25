import { deriveReward } from '../../domain/coins';
import type { Proposal } from '../../domain/proposal';
import { useTranslation } from '../../i18n/LocaleProvider';
import { localize, localizeAny } from '../../i18n/localize';
import { categoryLabel } from '../../lib/category';
import { formatGroupSize, taskType } from '../../lib/group';
import { Chip } from '../../ui/Chip';
import { CoinAmount } from '../../ui/CoinAmount';

/**
 * What a proposal says, in the bands of a task's or a reward's card (spec 5), so it reads like the
 * item it would become: the coins a task would pay by the formula, or the reward's price, and the
 * same chips.
 */
export function useProposalFacts(proposal: Proposal) {
  const { t, locale } = useTranslation();
  const categories = proposal.categories.map((category) => (
    <Chip key={category.cs}>{categoryLabel(localize(category, locale))}</Chip>
  ));
  if (proposal.kind === 'task') {
    const type = taskType(proposal.minPlayers, proposal.maxPlayers);
    return {
      title: localizeAny(proposal.name, locale),
      description: localizeAny(proposal.description, locale),
      topRight: <CoinAmount amount={deriveReward(proposal.difficulty)} signed />,
      difficulty: proposal.difficulty,
      chips: (
        <>
          {categories}
          {type === 'pair' && <Chip tone="accent">{t('tasks.pairChip')}</Chip>}
          {type === 'group' && (
            <Chip tone="accent">
              {t('tasks.groupSize', {
                size: formatGroupSize(proposal.minPlayers, proposal.maxPlayers),
              })}
            </Chip>
          )}
        </>
      ),
    };
  }
  return {
    title: localizeAny(proposal.name, locale),
    description: localizeAny(proposal.description, locale),
    topRight: <CoinAmount amount={proposal.price} />,
    difficulty: null,
    chips: (
      <>
        <Chip
          tone={
            proposal.form === 'reward'
              ? 'success'
              : proposal.form === 'punish_all'
                ? 'danger'
                : 'warning'
          }
        >
          {t(`rewards.forms.${proposal.form}`)}
        </Chip>
        {categories}
      </>
    ),
  };
}
