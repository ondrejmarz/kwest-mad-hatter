import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { db } from '../../../data/firebase';
import { rejectProposal } from '../../../data/transactions/decideProposal';
import type { ProposalKind } from '../../../domain/proposal';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Card } from '../../../ui/Card';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { listOf, ProposalHeader, proposalErrorKey, ReasonForm } from '../../proposals';
import { useProposals, useSession } from '../../session';

/**
 * "Zamítnout návrh" (`/tasks/proposals/:proposalId/reject`, and under the rewards), an organizer's
 * screen (spec 5): the proposal, and the short reason its author will read.
 */
export function RejectProposalScreen({ kind }: { kind: ProposalKind }) {
  const { t } = useTranslation();
  const { proposalId } = useParams();
  const back = `/${listOf(kind)}`;
  const goBack = useGoBack(back);
  const { turnus, role } = useSession();
  const proposals = useProposals();
  // Once sent the proposal leaves the list, which must not count as gone.
  const [phase, setPhase] = useState<'editing' | 'saving'>('editing');
  const [error, setError] = useState<string | null>(null);

  const proposal =
    proposals.status === 'ready'
      ? (proposals.data.find((candidate) => candidate.id === proposalId) ?? null)
      : null;
  const gone = proposals.status !== 'loading' && (proposal === null || proposal.kind !== kind);
  if (role !== 'admin' || (gone && phase === 'editing')) return <Navigate to={back} replace />;

  const reject = async (reason: string): Promise<void> => {
    if (turnus === null || proposal === null) return;
    setPhase('saving');
    setError(null);
    const result = await rejectProposal(db, turnus.id, proposal.id, reason);
    if (result.ok) {
      goBack();
      return;
    }
    setPhase('editing');
    setError(t(...proposalErrorKey(result.error)));
  };

  return (
    <SubScreen title={t('proposals.rejectTitle')} backTo={back} loading={proposal === null}>
      {proposal !== null && (
        <Card className="flex flex-col gap-4">
          <ProposalHeader proposal={proposal} />
          <ReasonForm
            submitLabel={t('proposals.rejectTitle')}
            busy={phase === 'saving'}
            error={error}
            onSubmit={(reason) => void reject(reason)}
          />
        </Card>
      )}
    </SubScreen>
  );
}
