import type { Proposal } from '../../domain/proposal';
import { CardLayout } from '../../ui/CardLayout';

import { useProposalFacts } from './ProposalFacts';

/** The top of a proposal's sheet and screens: its card in full, the description unclamped. */
export function ProposalHeader({ proposal }: { proposal: Proposal }) {
  const facts = useProposalFacts(proposal);
  return (
    <CardLayout
      title={facts.title}
      topRight={facts.topRight}
      chips={facts.chips}
      {...(facts.description !== '' ? { description: facts.description } : {})}
      clampDescription={false}
    />
  );
}
