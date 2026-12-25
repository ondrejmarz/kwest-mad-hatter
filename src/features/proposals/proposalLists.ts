import type { Proposal, ProposalKind } from '../../domain/proposal';

/** The tab a kind of proposal lives under, which is also where its screens open. */
export const listOf = (kind: ProposalKind): 'tasks' | 'rewards' =>
  kind === 'task' ? 'tasks' : 'rewards';

/** The proposals of one kind, oldest first, the order an organizer works through them in. */
export const proposalsOfKind = (proposals: readonly Proposal[], kind: ProposalKind): Proposal[] =>
  proposals
    .filter((proposal) => proposal.kind === kind)
    .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
