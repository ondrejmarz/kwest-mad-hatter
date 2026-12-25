import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { db } from '../../../data/firebase';
import { proposeToLibrary } from '../../../data/libraryProposals';
import { deriveReward } from '../../../domain/coins';
import { canProposeToLibrary, libraryStateOf } from '../../../domain/libraryProposal';
import type { ProposalKind } from '../../../domain/proposal';
import type { Reward, Task } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { CardLayout } from '../../../ui/CardLayout';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { listOf, proposalErrorKey, useGroupLibraryProposals } from '../../proposals';
import {
  useCatalogRewards,
  useCatalogTasks,
  useMyPlayer,
  useSession,
  useTurnus,
} from '../../session';

// What the library gets: the item as the group has it, less what is the group's alone.
const taskSnapshot = (task: Task) => ({
  kind: 'task' as const,
  item: {
    name: task.name,
    description: task.description,
    categories: task.categories,
    difficulty: task.difficulty,
    minPlayers: task.minPlayers,
    maxPlayers: task.maxPlayers,
    coinReward: task.coinReward,
    manualCoins: task.coinReward !== deriveReward(task.difficulty),
  },
});
const rewardSnapshot = (reward: Reward) => ({
  kind: 'reward' as const,
  item: {
    name: reward.name,
    description: reward.description,
    categories: reward.categories,
    price: reward.price,
    form: reward.form,
    minTargets: reward.minTargets,
    maxTargets: reward.maxTargets,
  },
});

/**
 * "Navrhnout do knihovny" (`/tasks/:itemId/to-library`, and under the rewards), an organizer's screen
 * (spec 5): one of the group's own items goes to the app owner, who may add it to the library for
 * every group. A copy from the library, or one already waiting there, goes back to the list.
 */
export function ProposeToLibraryScreen({ kind }: { kind: ProposalKind }) {
  const { t, locale } = useTranslation();
  const { itemId } = useParams();
  const back = `/${listOf(kind)}`;
  const goBack = useGoBack(back);
  const { turnus, role } = useSession();
  const live = useTurnus();
  const myPlayer = useMyPlayer();
  const tasks = useCatalogTasks();
  const rewards = useCatalogRewards();
  const libraryProposals = useGroupLibraryProposals();
  const [phase, setPhase] = useState<'editing' | 'saving'>('editing');
  const [error, setError] = useState<string | null>(null);

  const catalog = kind === 'task' ? tasks : rewards;
  const item =
    catalog.status === 'ready'
      ? (catalog.data.find((candidate: Task | Reward) => candidate.id === itemId) ?? null)
      : null;
  const allowed = item !== null && canProposeToLibrary(libraryStateOf(item, libraryProposals));
  if (role !== 'admin' || (catalog.status !== 'loading' && !allowed && phase === 'editing')) {
    return <Navigate to={back} replace />;
  }

  const send = async (): Promise<void> => {
    if (turnus === null || item === null || phase === 'saving') return;
    setPhase('saving');
    setError(null);
    const result = await proposeToLibrary(
      db,
      {
        turnusId: turnus.id,
        // The rules compare it with the group's name as it is now.
        turnusName: live.status === 'ready' && live.data !== null ? live.data.name : turnus.name,
        itemId: item.id,
        proposedByName: myPlayer?.status === 'approved' ? myPlayer.name : null,
        proposedBy: item.proposedBy,
      },
      kind === 'task' ? taskSnapshot(item as Task) : rewardSnapshot(item as Reward),
    );
    if (result.ok) {
      goBack();
      return;
    }
    setPhase('editing');
    setError(t(...proposalErrorKey(result.error)));
  };

  return (
    <SubScreen title={t('library.propose')} backTo={back} loading={item === null}>
      {item !== null && (
        <Card className="flex flex-col gap-4">
          <div>
            <CardLayout
              title={localize(item.name, locale)}
              {...(item.description.cs !== ''
                ? { description: localize(item.description, locale) }
                : {})}
              clampDescription={false}
            />
          </div>
          <p className="text-sm text-content-muted">{t('library.proposeText')}</p>
          <FormError message={error} />
          <Button disabled={phase === 'saving'} onClick={() => void send()}>
            {t('library.propose')}
          </Button>
        </Card>
      )}
    </SubScreen>
  );
}
