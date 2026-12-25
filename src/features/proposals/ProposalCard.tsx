import { memo } from 'react';

import type { Proposal } from '../../domain/proposal';
import { useTranslation } from '../../i18n/LocaleProvider';
import { DifficultyBar } from '../../ui/DifficultyBar';
import { ListCard } from '../../ui/ListCard';

import { useProposalFacts } from './ProposalFacts';

/**
 * A proposal in a list (spec 5), laid out like the task or reward it would become. An organizer
 * also sees whose it is.
 */
export const ProposalCard = memo(function ProposalCard({
  proposal,
  showAuthor,
  onOpen,
}: {
  proposal: Proposal;
  showAuthor: boolean;
  onOpen: (id: string) => void;
}) {
  const { t } = useTranslation();
  const facts = useProposalFacts(proposal);
  return (
    <ListCard
      onClick={() => onOpen(proposal.id)}
      title={facts.title}
      topRight={facts.topRight}
      chips={facts.chips}
      {...(facts.description !== '' ? { description: facts.description } : {})}
      {...(showAuthor
        ? {
            footerLeft: (
              <span className="text-xs text-content-muted">
                {t('proposals.by', { name: proposal.playerName })}
              </span>
            ),
          }
        : {})}
      {...(facts.difficulty !== null ? { edge: <DifficultyBar value={facts.difficulty} /> } : {})}
    />
  );
});
