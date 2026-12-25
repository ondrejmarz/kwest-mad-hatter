import { useMemo, useState } from 'react';

import { toTurnusSettings } from '../../data/schemas/turnus';
import { libraryStateOf } from '../../domain/libraryProposal';
import type { Reward, RewardForm } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { localize } from '../../i18n/localize';
import type { Locale } from '../../i18n/translate';
import { csCollator } from '../../lib/collator';
import { byNumber, byText } from '../../lib/sort';
import { usePersistentState } from '../../platform/storage/usePersistentState';
import { CardGrid } from '../../ui/CardGrid';
import { EmptyState } from '../../ui/EmptyState';
import { Select } from '../../ui/Select';
import { Spinner } from '../../ui/Spinner';
import { ProposalsSection, useGroupLibraryProposals, useProposeActions } from '../proposals';
import {
  HeadingActions,
  useCatalogRewards,
  useMyBids,
  useMyPlayer,
  useOpenScreen,
  useSession,
  useTurnus,
} from '../session';

import { RewardActionsSheet } from './components/RewardActionsSheet';
import { RewardCard } from './components/RewardCard';
import { useRewardCounts } from './useRewardCounts';

const REWARD_SORTS = ['nameAsc', 'nameDesc', 'coinsAsc', 'coinsDesc'] as const;
type RewardSort = (typeof REWARD_SORTS)[number];
const FORMS: readonly RewardForm[] = ['reward', 'punish_someone', 'punish_all'];

function rewardComparator(sort: RewardSort, locale: Locale): (a: Reward, b: Reward) => number {
  switch (sort) {
    case 'nameAsc':
      return byText((reward) => localize(reward.name, locale), 'asc');
    case 'nameDesc':
      return byText((reward) => localize(reward.name, locale), 'desc');
    case 'coinsAsc':
      return byNumber((reward) => reward.price, 'asc');
    case 'coinsDesc':
      return byNumber((reward) => reward.price, 'desc');
  }
}

/**
 * Reward catalog (spec 9.3): sort, filter by form. A tap on a reward offers what can be done with it
 * (a bid in the hidden auction, an organizer's edit), each on a screen of its own; an organizer adds
 * one with "+" or copies some in from the library (spec 4), both on the heading's row. Above the
 * list wait the proposals (spec 5): every one for an organizer, the own ones for a player, who
 * proposes from the heading.
 * Players see only active rewards; an admin also sees the inactive ones, greyed out at the end, so a
 * deactivated reward can be reopened and switched back on.
 */
export function RewardsScreen() {
  const { t, locale } = useTranslation();
  const { role } = useSession();
  const rewardsState = useCatalogRewards();
  const turnusState = useTurnus();
  const myPlayer = useMyPlayer();
  const bidsState = useMyBids();
  const openScreen = useOpenScreen();
  const isAdmin = role === 'admin';
  const proposeActions = useProposeActions('reward');
  const libraryProposals = useGroupLibraryProposals();

  const [sort, setSort] = usePersistentState<RewardSort>('kwest.rewards.sort', 'nameAsc');
  const [formFilter, setFormFilter] = usePersistentState<'' | RewardForm>('kwest.rewards.form', '');
  const [actingId, setActingId] = useState<string | null>(null);

  const turnus = turnusState.status === 'ready' ? turnusState.data : null;
  const settings = turnus !== null ? toTurnusSettings(turnus) : null;
  const myBids = bidsState.status === 'ready' ? bidsState.data : [];
  const { counts } = useRewardCounts(turnus?.id ?? null, turnus?.currentDay ?? null);

  const rewards = useMemo(() => {
    if (rewardsState.status !== 'ready') return [];
    const compare = rewardComparator(sort, locale);
    return rewardsState.data
      .filter((reward) => isAdmin || reward.active)
      .filter((reward) => formFilter === '' || reward.form === formFilter)
      .sort(
        (a, b) =>
          Number(!a.active) - Number(!b.active) ||
          compare(a, b) ||
          csCollator.compare(localize(a.name, locale), localize(b.name, locale)),
      );
  }, [rewardsState, isAdmin, sort, formFilter, locale]);

  // The live reward, so the sheet follows a change made meanwhile.
  const acting = rewards.find((reward) => reward.id === actingId) ?? null;

  if (rewardsState.status === 'loading') {
    return (
      <div className="flex justify-center py-10">
        <Spinner />
      </div>
    );
  }
  if (rewardsState.status === 'error') {
    return <EmptyState title={t('common.somethingWrong')} description={t('common.retry')} />;
  }

  return (
    <section className="flex flex-col gap-6">
      <HeadingActions
        actions={
          isAdmin
            ? [
                {
                  icon: 'library',
                  label: t('library.addTitle'),
                  onClick: () => openScreen('/rewards/library'),
                },
                {
                  icon: 'plus',
                  label: t('rewards.add'),
                  onClick: () => openScreen('/rewards/new'),
                },
              ]
            : proposeActions
        }
      />
      <ProposalsSection kind="reward" />
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select value={sort} onChange={(event) => setSort(event.target.value as RewardSort)}>
            {REWARD_SORTS.map((value) => (
              <option key={value} value={value}>
                {t(`sort.${value}`)}
              </option>
            ))}
          </Select>
          <Select
            value={formFilter}
            onChange={(event) => setFormFilter(event.target.value as '' | RewardForm)}
          >
            <option value="">{t('rewards.filterAll')}</option>
            {FORMS.map((value) => (
              <option key={value} value={value}>
                {t(`rewards.forms.${value}`)}
              </option>
            ))}
          </Select>
        </div>

        {rewards.length === 0 ? (
          <EmptyState title={t('nav.rewards')} description={t('rewards.empty')} />
        ) : (
          <CardGrid>
            {rewards.map((reward) => (
              <RewardCard
                key={reward.id}
                reward={reward}
                reserved={myBids.some((bid) => bid.rewardId === reward.id)}
                interested={counts[reward.id] ?? 0}
                onOpen={setActingId}
              />
            ))}
          </CardGrid>
        )}
      </div>

      {acting !== null && (
        <RewardActionsSheet
          reward={acting}
          bid={myBids.find((bid) => bid.rewardId === acting.id) ?? null}
          activeBidCount={myBids.length}
          interested={counts[acting.id] ?? 0}
          settings={settings}
          hasCharacter={myPlayer !== null}
          isAdmin={isAdmin}
          libraryState={isAdmin ? libraryStateOf(acting, libraryProposals) : null}
          onClose={() => setActingId(null)}
        />
      )}
    </section>
  );
}
