import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import type { RewardFields, TaskFields } from '../../../data/catalogAdmin';
import { db } from '../../../data/firebase';
import { rejectLibraryProposal } from '../../../data/libraryProposals';
import { approveLibraryProposal } from '../../../data/transactions/approveLibraryProposal';
import type { DomainError } from '../../../domain/errors';
import { useTranslation } from '../../../i18n/LocaleProvider';
import type { Result } from '../../../lib/result';
import { Card } from '../../../ui/Card';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { proposalErrorKey, ReasonForm } from '../../proposals';
import { RewardForm } from '../../rewards';
import { TaskForm } from '../../tasks';
import { OwnerGate } from '../OwnerGate';

import { LibraryProposalHeader } from './LibraryProposalCard';
import { usePendingLibraryProposals } from './usePendingLibraryProposals';

const BACK = '/owner/proposals';

/**
 * "Přidat do knihovny" (`/owner/proposals/:proposalId/approve`) and "Zamítnout návrh" (`…/reject`),
 * the app owner's screens (spec 5). Adding opens the library's form on the proposal, where the owner
 * adds the other languages; turning down takes the reason the group's organizers will see. A
 * proposal decided or taken back meanwhile goes back to the queue.
 */
export function LibraryProposalDecideScreen({ decision }: { decision: 'approve' | 'reject' }) {
  return (
    <OwnerGate>
      <LibraryProposalDecide decision={decision} />
    </OwnerGate>
  );
}

function LibraryProposalDecide({ decision }: { decision: 'approve' | 'reject' }) {
  const { t } = useTranslation();
  const { proposalId } = useParams();
  const goBack = useGoBack(BACK);
  const state = usePendingLibraryProposals();
  // Once decided the proposal leaves the queue, which must not count as gone.
  const [phase, setPhase] = useState<'editing' | 'saving'>('editing');
  const [error, setError] = useState<string | null>(null);

  const proposal =
    state.status === 'ready'
      ? (state.data.find((candidate) => candidate.id === proposalId) ?? null)
      : null;
  if (state.status !== 'loading' && proposal === null && phase === 'editing') {
    return <Navigate to={BACK} replace />;
  }

  const save = async (decide: () => Promise<Result<void, DomainError>>): Promise<void> => {
    if (phase === 'saving') return;
    setPhase('saving');
    setError(null);
    const result = await decide();
    if (result.ok) {
      goBack();
      return;
    }
    setPhase('editing');
    setError(t(...proposalErrorKey(result.error)));
  };

  const busy = phase === 'saving';
  return (
    <SubScreen
      title={t(decision === 'approve' ? 'library.approveTitle' : 'library.rejectTitle')}
      backTo={BACK}
      loading={proposal === null}
    >
      {proposal !== null && (
        <Card className="flex flex-col gap-4">
          {decision === 'reject' ? (
            <>
              <LibraryProposalHeader proposal={proposal} />
              <ReasonForm
                submitLabel={t('library.rejectTitle')}
                busy={busy}
                error={error}
                onSubmit={(reason) =>
                  void save(() => rejectLibraryProposal(db, proposal.id, reason))
                }
              />
            </>
          ) : proposal.kind === 'task' ? (
            <TaskForm
              initial={{ ...proposal.item, active: true }}
              busy={busy}
              error={error}
              onSubmit={(fields: TaskFields) =>
                void save(() => approveLibraryProposal(db, proposal, fields))
              }
            />
          ) : (
            <RewardForm
              initial={{ ...proposal.item, exclusivePerDay: true, active: true }}
              busy={busy}
              error={error}
              onSubmit={(fields: RewardFields) =>
                void save(() => approveLibraryProposal(db, proposal, fields))
              }
            />
          )}
        </Card>
      )}
    </SubScreen>
  );
}
