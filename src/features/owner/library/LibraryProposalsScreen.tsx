import { useMemo, useState } from 'react';

import { findSimilarNames, type LibraryProposal } from '../../../domain/libraryProposal';
import type { LocalizedText } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { ActionSheet } from '../../../ui/ActionSheet';
import { CardGrid } from '../../../ui/CardGrid';
import { EmptyState } from '../../../ui/EmptyState';
import { SubScreen } from '../../../ui/SubScreen';
import { useLibrary } from '../../library';
import { useOpenScreen } from '../../session';
import { OwnerGate } from '../OwnerGate';

import { LibraryProposalCard, LibraryProposalHeader } from './LibraryProposalCard';
import { usePendingLibraryProposals } from './usePendingLibraryProposals';

/**
 * "Návrhy do knihovny" (`/owner/proposals`), the app owner's screen (spec 5): what organizers sent
 * from their groups, oldest first. A tap shows where it came from, whose idea it was and which
 * library items have a similar name, and offers adding it to the library or turning it down.
 */
export function LibraryProposalsScreen() {
  return (
    <OwnerGate>
      <LibraryProposals />
    </OwnerGate>
  );
}

function LibraryProposals() {
  const { t, locale } = useTranslation();
  const openScreen = useOpenScreen();
  const state = usePendingLibraryProposals();
  const library = useLibrary();
  const [openId, setOpenId] = useState<string | null>(null);

  const proposals = state.status === 'ready' ? state.data : [];
  const open = proposals.find((proposal) => proposal.id === openId) ?? null;
  const similar = useMemo(() => {
    if (open === null) return [];
    const items: readonly { readonly name: LocalizedText }[] =
      open.kind === 'task'
        ? library.tasks.status === 'ready'
          ? library.tasks.data
          : []
        : library.rewards.status === 'ready'
          ? library.rewards.data
          : [];
    return findSimilarNames(open.item.name, items).map((item) => localize(item.name, locale));
  }, [open, library.tasks, library.rewards, locale]);

  const origin = (proposal: LibraryProposal): string =>
    t('library.proposalBy', {
      name: proposal.proposedByName ?? t('library.proposalOrganizer'),
    });

  return (
    <SubScreen
      title={t('library.proposalsTitle')}
      backTo="/owner"
      loading={state.status === 'loading'}
    >
      {proposals.length === 0 ? (
        <EmptyState title={t('library.proposalsEmpty')} />
      ) : (
        <CardGrid>
          {proposals.map((proposal) => (
            <LibraryProposalCard key={proposal.id} proposal={proposal} onOpen={setOpenId} />
          ))}
        </CardGrid>
      )}
      {open !== null && (
        <ActionSheet
          ariaLabel={localize(open.item.name, locale)}
          header={<LibraryProposalHeader proposal={open} />}
          note={
            <>
              <p>{t('library.proposalGroup', { name: open.turnusName })}</p>
              <p>{origin(open)}</p>
              {open.proposedBy !== null && (
                <p>{t('library.proposalIdea', { name: open.proposedBy.playerName })}</p>
              )}
              {similar.length > 0 && (
                <p className="text-warning">
                  {t('library.similar', { names: similar.join(', ') })}
                </p>
              )}
            </>
          }
          actions={[
            {
              id: 'approve',
              icon: 'check',
              label: t('library.approveTitle'),
              onSelect: () => openScreen(`/owner/proposals/${open.id}/approve`),
            },
            {
              id: 'reject',
              icon: 'close',
              label: t('library.rejectTitle'),
              danger: true,
              onSelect: () => openScreen(`/owner/proposals/${open.id}/reject`),
            },
          ]}
          onClose={() => setOpenId(null)}
        />
      )}
    </SubScreen>
  );
}
