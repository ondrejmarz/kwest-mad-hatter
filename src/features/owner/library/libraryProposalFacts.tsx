import type { LibraryProposal } from '../../../domain/libraryProposal';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { categoryLabel } from '../../../lib/category';
import { formatGroupSize, taskType } from '../../../lib/group';
import { Chip } from '../../../ui/Chip';
import { CoinAmount } from '../../../ui/CoinAmount';

/**
 * A proposal for the library in the bands of a card (spec 5), as its item would look: name, the
 * coins or the price, the chips and the description.
 */
export function useLibraryProposalFacts(proposal: LibraryProposal) {
  const { t, locale } = useTranslation();
  const categories = proposal.item.categories.map((category) => (
    <Chip key={category.cs}>{categoryLabel(localize(category, locale))}</Chip>
  ));
  const shared = {
    title: localize(proposal.item.name, locale),
    description: localize(proposal.item.description, locale),
  };
  if (proposal.kind === 'task') {
    const { item } = proposal;
    const type = taskType(item.minPlayers, item.maxPlayers);
    return {
      ...shared,
      topRight: <CoinAmount amount={item.coinReward} signed />,
      chips: (
        <>
          {categories}
          {type === 'pair' && <Chip tone="accent">{t('tasks.pairChip')}</Chip>}
          {type === 'group' && (
            <Chip tone="accent">
              {t('tasks.groupSize', { size: formatGroupSize(item.minPlayers, item.maxPlayers) })}
            </Chip>
          )}
        </>
      ),
    };
  }
  const { item } = proposal;
  return {
    ...shared,
    topRight: <CoinAmount amount={item.price} />,
    chips: (
      <>
        <Chip
          tone={
            item.form === 'reward' ? 'success' : item.form === 'punish_all' ? 'danger' : 'warning'
          }
        >
          {t(`rewards.forms.${item.form}`)}
        </Chip>
        {categories}
      </>
    ),
  };
}
