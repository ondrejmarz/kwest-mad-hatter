import { useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { db } from '../../data/firebase';
import { submitProposal } from '../../data/proposals';
import { freeProposalSlot, type ProposalDraft, type ProposalKind } from '../../domain/proposal';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Card } from '../../ui/Card';
import { SubScreen } from '../../ui/SubScreen';
import { useGoBack } from '../../ui/useGoBack';
import {
  useCatalogRewards,
  useCatalogTasks,
  useMyPlayer,
  usePlayers,
  useProposals,
  useSession,
} from '../session';

import { catalogCategories } from './catalogCategories';
import { proposalErrorKey } from './proposalErrorKey';
import { ProposalForm } from './ProposalForm';
import { listOf } from './proposalLists';

/**
 * "Navrhnout úkol" (`/tasks/propose`) and "Navrhnout odměnu" (`/rewards/propose`), a player's screen
 * (spec 5). With all their slots taken it says the next one has to wait. Anyone without an approved
 * character, and an organizer, goes back to the list.
 */
export function ProposeScreen({ kind }: { kind: ProposalKind }) {
  const { t, locale } = useTranslation();
  const back = `/${listOf(kind)}`;
  const goBack = useGoBack(back);
  const { turnus, role } = useSession();
  const players = usePlayers();
  const myPlayer = useMyPlayer();
  const proposals = useProposals();
  const tasks = useCatalogTasks();
  const rewards = useCatalogRewards();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const catalog = kind === 'task' ? tasks : rewards;
  const categories = useMemo(
    () =>
      catalog.status === 'ready'
        ? catalogCategories(
            catalog.data.filter((item) => item.active),
            locale,
          )
        : [],
    [catalog, locale],
  );

  if (role === 'admin' || (players.status !== 'loading' && myPlayer?.status !== 'approved')) {
    return <Navigate to={back} replace />;
  }
  const ready = turnus !== null && myPlayer !== null && proposals.status === 'ready';
  const slot =
    ready && myPlayer !== null && proposals.status === 'ready'
      ? freeProposalSlot(
          myPlayer.id,
          proposals.data.map((proposal) => proposal.id),
        )
      : null;

  const send = async (draft: ProposalDraft): Promise<void> => {
    if (turnus === null || myPlayer === null || slot === null || busy) return;
    setBusy(true);
    setError(null);
    const result = await submitProposal(db, turnus.id, myPlayer.id, myPlayer.name, slot, draft);
    setBusy(false);
    if (result.ok) goBack();
    else setError(t(...proposalErrorKey(result.error)));
  };

  return (
    <SubScreen
      title={t(kind === 'task' ? 'proposals.proposeTask' : 'proposals.proposeReward')}
      backTo={back}
      loading={!ready}
    >
      <Card>
        {slot === null ? (
          <p className="text-sm text-content-muted">{t('proposals.slotsFull')}</p>
        ) : (
          <ProposalForm
            kind={kind}
            categories={categories}
            busy={busy}
            error={error}
            onSubmit={(draft) => void send(draft)}
          />
        )}
      </Card>
    </SubScreen>
  );
}
