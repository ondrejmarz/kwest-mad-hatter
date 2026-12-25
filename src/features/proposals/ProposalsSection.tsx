import { useMemo, useState } from 'react';

import { freeProposalSlot, type ProposalKind } from '../../domain/proposal';
import { useTranslation } from '../../i18n/LocaleProvider';
import { CardGrid } from '../../ui/CardGrid';
import { Section } from '../../ui/Section';
import { useMyPlayer, useProposals, useSession } from '../session';

import { ProposalCard } from './ProposalCard';
import { proposalsOfKind } from './proposalLists';
import { ProposalSheet } from './ProposalSheet';

/**
 * The proposals at the top of the tasks or the rewards (spec 5): for an organizer "Návrhy", every one
 * of that kind waiting on them, with its author; for a player "Moje návrhy", their own, with a word
 * when all their slots are taken. A tap opens what can be done with one. Gone while there are none.
 */
export function ProposalsSection({ kind }: { kind: ProposalKind }) {
  const { t } = useTranslation();
  const { role } = useSession();
  const state = useProposals();
  const myPlayer = useMyPlayer();
  const [openId, setOpenId] = useState<string | null>(null);
  const isAdmin = role === 'admin';

  const all = useMemo(() => (state.status === 'ready' ? state.data : []), [state]);
  const list = useMemo(() => proposalsOfKind(all, kind), [all, kind]);
  if (list.length === 0) return null;

  const full =
    !isAdmin &&
    myPlayer !== null &&
    freeProposalSlot(
      myPlayer.id,
      all.map((proposal) => proposal.id),
    ) === null;
  // The live proposal, so the sheet closes when it is decided or withdrawn meanwhile.
  const open = list.find((proposal) => proposal.id === openId) ?? null;

  return (
    <Section title={t(isAdmin ? 'proposals.title' : 'proposals.mine')}>
      {full && <p className="text-sm text-content-muted">{t('proposals.slotsFull')}</p>}
      <CardGrid>
        {list.map((proposal) => (
          <ProposalCard
            key={proposal.id}
            proposal={proposal}
            showAuthor={isAdmin}
            onOpen={setOpenId}
          />
        ))}
      </CardGrid>
      {open !== null && (
        <ProposalSheet proposal={open} isAdmin={isAdmin} onClose={() => setOpenId(null)} />
      )}
    </Section>
  );
}
