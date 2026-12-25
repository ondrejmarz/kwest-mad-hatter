import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import type { RewardFields, TaskFields } from '../../../data/catalogAdmin';
import { db } from '../../../data/firebase';
import {
  approveRewardProposal,
  approveTaskProposal,
} from '../../../data/transactions/decideProposal';
import type { DomainError } from '../../../domain/errors';
import { type ProposalKind, proposedReward, proposedTask } from '../../../domain/proposal';
import { useTranslation } from '../../../i18n/LocaleProvider';
import type { Result } from '../../../lib/result';
import { Card } from '../../../ui/Card';
import { CoinAmount } from '../../../ui/CoinAmount';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { listOf, proposalErrorKey } from '../../proposals';
import { RewardForm } from '../../rewards';
import { useProposals, useSession, useTurnus } from '../../session';
import { TaskForm } from '../../tasks';

/**
 * "Schválit návrh" (`/tasks/proposals/:proposalId/approve`, and under the rewards), an organizer's
 * screen (spec 5): the organizer's own form opened on the proposal, to edit, translate and set the
 * coins before saving it as the group's item. It says what the author gets when the group pays for
 * proposals. A proposal that is gone goes back to the list.
 */
export function ApproveProposalScreen({ kind }: { kind: ProposalKind }) {
  const { t } = useTranslation();
  const { proposalId } = useParams();
  const back = `/${listOf(kind)}`;
  const goBack = useGoBack(back);
  const { turnus, role } = useSession();
  const turnusState = useTurnus();
  const proposals = useProposals();
  // Once saving starts the proposal leaves the list, which must not count as gone.
  const [phase, setPhase] = useState<'editing' | 'saving'>('editing');
  const [error, setError] = useState<string | null>(null);

  const proposal =
    proposals.status === 'ready'
      ? (proposals.data.find((candidate) => candidate.id === proposalId) ?? null)
      : null;
  const gone = proposals.status !== 'loading' && (proposal === null || proposal.kind !== kind);
  if (role !== 'admin' || (gone && phase === 'editing')) return <Navigate to={back} replace />;

  const reward =
    turnusState.status === 'ready' && turnusState.data !== null
      ? turnusState.data.proposalReward
      : 0;

  const save = async (approve: () => Promise<Result<string, DomainError>>): Promise<void> => {
    if (phase === 'saving') return;
    setPhase('saving');
    setError(null);
    const result = await approve();
    if (result.ok) {
      goBack();
      return;
    }
    setPhase('editing');
    setError(t(...proposalErrorKey(result.error)));
  };

  return (
    <SubScreen title={t('proposals.approveTitle')} backTo={back} loading={proposal === null}>
      {turnus !== null && proposal !== null && (
        <Card>
          <div className="mb-4 flex flex-col gap-1 text-sm text-content-muted">
            <p>{t('proposals.authorLine', { name: proposal.playerName })}</p>
            {reward > 0 && (
              <p className="flex items-center gap-2">
                {t('proposals.rewardForAuthor', { name: proposal.playerName })}
                <CoinAmount amount={reward} signed />
              </p>
            )}
          </div>
          {proposal.kind === 'task' ? (
            <TaskForm
              initial={{ ...proposedTask(proposal), manualCoins: false, active: true }}
              busy={phase === 'saving'}
              error={error}
              onSubmit={(fields: TaskFields) =>
                void save(() => approveTaskProposal(db, turnus.id, proposal.id, fields))
              }
            />
          ) : (
            <RewardForm
              initial={{ ...proposedReward(proposal), exclusivePerDay: true, active: true }}
              busy={phase === 'saving'}
              error={error}
              onSubmit={(fields: RewardFields) =>
                void save(() => approveRewardProposal(db, turnus.id, proposal.id, fields))
              }
            />
          )}
        </Card>
      )}
    </SubScreen>
  );
}
