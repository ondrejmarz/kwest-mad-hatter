import type { LibraryProposal } from '../../../domain/libraryProposal';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { CardLayout } from '../../../ui/CardLayout';
import { ListCard } from '../../../ui/ListCard';

import { useLibraryProposalFacts } from './libraryProposalFacts';

/** A proposal for the library in the owner's queue (spec 5), with the group it came from. */
export function LibraryProposalCard({
  proposal,
  onOpen,
}: {
  proposal: LibraryProposal;
  onOpen: (id: string) => void;
}) {
  const { t } = useTranslation();
  const facts = useLibraryProposalFacts(proposal);
  return (
    <ListCard
      onClick={() => onOpen(proposal.id)}
      title={facts.title}
      topRight={facts.topRight}
      chips={facts.chips}
      {...(facts.description !== '' ? { description: facts.description } : {})}
      footerLeft={
        <span className="text-xs text-content-muted">
          {t('library.proposalGroup', { name: proposal.turnusName })}
        </span>
      }
    />
  );
}

/** The top of a proposal's sheet and screens: its card in full, the description unclamped. */
export function LibraryProposalHeader({ proposal }: { proposal: LibraryProposal }) {
  const facts = useLibraryProposalFacts(proposal);
  return (
    <div>
      <CardLayout
        title={facts.title}
        topRight={facts.topRight}
        chips={facts.chips}
        {...(facts.description !== '' ? { description: facts.description } : {})}
        clampDescription={false}
      />
    </div>
  );
}
