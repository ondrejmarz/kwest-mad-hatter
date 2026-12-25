import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { createReward, type RewardFields, updateReward } from '../../../data/catalogAdmin';
import { deleteGroupReward } from '../../../data/deletions';
import { db } from '../../../data/firebase';
import { editMarksModified } from '../../../domain/library';
import { authorOf } from '../../../domain/proposal';
import type { Reward } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { Card } from '../../../ui/Card';
import { DeleteCard } from '../../../ui/DeleteCard';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { useCatalogRewards, useMyPlayer, useSession, useTurnus } from '../../session';
import { RewardForm } from '../components/RewardForm';
import { useRewardCounts } from '../useRewardCounts';

const BACK = '/rewards';

/**
 * "Nová odměna" (`/rewards/new`) and "Upravit odměnu" (`/rewards/:rewardId/edit`), an organizer's
 * screens. A reward that is gone goes back to the list. Under an existing reward's card the
 * organizer deletes it.
 */
export function RewardEditScreen() {
  const { t } = useTranslation();
  const { rewardId } = useParams();
  const { turnus, role } = useSession();
  const rewardsState = useCatalogRewards();
  const creating = rewardId === undefined;
  const reward =
    !creating && rewardsState.status === 'ready'
      ? (rewardsState.data.find((candidate) => candidate.id === rewardId) ?? null)
      : null;
  // A reward this screen deleted is on its way back already; it must not redirect a second time.
  const [deleting, setDeleting] = useState(false);
  const gone = !creating && rewardsState.status !== 'loading' && reward === null && !deleting;
  if (role !== 'admin' || gone) return <Navigate to={BACK} replace />;
  return (
    <SubScreen
      title={t(creating ? 'rewards.createTitle' : 'rewards.editTitle')}
      backTo={BACK}
      loading={turnus === null || (!creating && reward === null)}
    >
      {turnus !== null && (creating || reward !== null) && (
        <Card>
          <RewardEditForm reward={reward} turnusId={turnus.id} />
        </Card>
      )}
      {turnus !== null && reward !== null && (
        <RewardDeletion reward={reward} turnusId={turnus.id} onDelete={() => setDeleting(true)} />
      )}
    </SubScreen>
  );
}

/** Saves to the local cache and syncs once online; a changed library copy counts as edited. */
function RewardEditForm({ reward, turnusId }: { reward: Reward | null; turnusId: string }) {
  const goBack = useGoBack(BACK);
  const author = authorOf(useMyPlayer());

  const save = (fields: RewardFields): void => {
    if (reward === null) void createReward(db, turnusId, fields, author);
    else void updateReward(db, turnusId, reward.id, fields, editMarksModified(reward, fields));
    goBack();
  };

  return <RewardForm initial={reward} onSubmit={save} />;
}

/**
 * Deletes the reward from the group only, never from the library (spec 9.4), saying whether the
 * library can bring it back and how many of the round's bids come to nothing with it.
 */
function RewardDeletion({
  reward,
  turnusId,
  onDelete,
}: {
  reward: Reward;
  turnusId: string;
  onDelete: () => void;
}) {
  const { t, locale } = useTranslation();
  const turnusState = useTurnus();
  const currentDay = turnusState.status === 'ready' ? (turnusState.data?.currentDay ?? null) : null;
  const { counts } = useRewardCounts(turnusId, currentDay);
  const goBack = useGoBack(BACK);
  const bids = counts[reward.id] ?? 0;

  const remove = (): void => {
    onDelete();
    goBack();
    void deleteGroupReward(db, turnusId, reward.id);
  };

  return (
    <DeleteCard
      label={t('deletion.deleteReward')}
      confirmLabel={t('deletion.confirm')}
      onConfirm={remove}
    >
      <p>
        {t('deletion.rewardGroup', { name: localize(reward.name, locale) })}{' '}
        {t(reward.origin === 'library' ? 'deletion.rewardFromLibrary' : 'deletion.rewardOwn')}
      </p>
      {bids > 0 && <p>{t('deletion.rewardBids', { count: bids })}</p>}
    </DeleteCard>
  );
}
