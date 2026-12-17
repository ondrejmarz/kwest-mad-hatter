import { Navigate, useParams } from 'react-router-dom';

import { createReward, type RewardFields, updateReward } from '../../../data/catalogAdmin';
import { db } from '../../../data/firebase';
import { editMarksModified } from '../../../domain/library';
import type { Reward } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Card } from '../../../ui/Card';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { useCatalogRewards, useSession } from '../../session';
import { RewardForm } from '../components/RewardForm';

const BACK = '/rewards';

/**
 * "Nová odměna" (`/rewards/new`) and "Upravit odměnu" (`/rewards/:rewardId/edit`), an organizer's
 * screens. A reward that is gone goes back to the list.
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
  const gone = !creating && rewardsState.status !== 'loading' && reward === null;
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
    </SubScreen>
  );
}

/** Saves to the local cache and syncs once online; a changed library copy counts as edited. */
function RewardEditForm({ reward, turnusId }: { reward: Reward | null; turnusId: string }) {
  const goBack = useGoBack(BACK);

  const save = (fields: RewardFields): void => {
    if (reward === null) void createReward(db, turnusId, fields);
    else void updateReward(db, turnusId, reward.id, fields, editMarksModified(reward, fields));
    goBack();
  };

  return <RewardForm initial={reward} onSubmit={save} />;
}
