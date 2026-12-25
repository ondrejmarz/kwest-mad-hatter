import type { RewardContent, TaskContent } from './library';
import type { ItemOrigin, LocalizedText, ProposedBy } from './types';

/**
 * Organizers' proposals for the library (spec 5). Only an item the group made itself can go, as a
 * snapshot of what it says; a player's proposal gets there once the group has approved it, its
 * author named on the way. The app owner approves it, possibly after editing it and adding the
 * translations, which makes it a library item and ties the group's item to it as a copy, or turns
 * it down with a reason the organizers see on the item.
 */

export type LibraryProposalStatus = 'pending' | 'approved' | 'rejected';

interface LibraryProposalMeta {
  readonly id: string;
  readonly turnusId: string;
  readonly turnusName: string;
  /** The item in the group it was made from. */
  readonly itemId: string;
  /** The organizer's character who sent it; null for an organizer without one. */
  readonly proposedByName: string | null;
  /** The player whose proposal the item was, when it was one. */
  readonly proposedBy: ProposedBy | null;
  readonly status: LibraryProposalStatus;
  /** The owner's reason for turning it down; empty otherwise. */
  readonly ownerNote: string;
  readonly createdAt: number;
}

export interface LibraryTaskProposal extends LibraryProposalMeta {
  readonly kind: 'task';
  readonly item: TaskContent & { readonly manualCoins: boolean };
}

export interface LibraryRewardProposal extends LibraryProposalMeta {
  readonly kind: 'reward';
  readonly item: RewardContent;
}

export type LibraryProposal = LibraryTaskProposal | LibraryRewardProposal;

/** Where a group's item stands with the library, as its organizers see it. */
export type LibraryState =
  | { readonly status: 'library' }
  | { readonly status: 'proposed' }
  | { readonly status: 'rejected'; readonly note: string }
  | { readonly status: 'none' };

/**
 * Where a group's item stands with the library: a copy is in it already, and an item of the group's
 * own is waiting on the owner, was turned down (with the latest proposal's reason) or was never
 * sent. Only the latest proposal for the item counts, so one sent again after a refusal waits anew.
 */
export function libraryStateOf(
  item: { readonly id: string; readonly origin: ItemOrigin },
  proposals: readonly LibraryProposal[],
): LibraryState {
  if (item.origin === 'library') return { status: 'library' };
  const latest = proposals
    .filter((proposal) => proposal.itemId === item.id)
    .reduce<LibraryProposal | null>(
      (last, proposal) => (last === null || proposal.createdAt > last.createdAt ? proposal : last),
      null,
    );
  if (latest === null) return { status: 'none' };
  if (latest.status === 'pending') return { status: 'proposed' };
  if (latest.status === 'rejected') return { status: 'rejected', note: latest.ownerNote };
  return { status: 'library' };
}

/** Whether the organizer may send the item to the library: their own, and not already waiting. */
export const canProposeToLibrary = (state: LibraryState): boolean =>
  state.status === 'none' || state.status === 'rejected';

const MIN_CONTAINED_LENGTH = 4;
const COMBINING_MARKS = /\p{M}/gu;
const SPACES = /\s+/g;

/** A name as it compares: no accents, lower case, single spaces. */
const fold = (text: string): string =>
  text.normalize('NFD').replace(COMBINING_MARKS, '').toLowerCase().replace(SPACES, ' ').trim();

const spellings = (text: LocalizedText): string[] => [
  ...new Set([text.cs, text.en, text.de].map(fold).filter((name) => name.length > 0)),
];

const alike = (a: string, b: string): boolean =>
  a === b ||
  (Math.min(a.length, b.length) >= MIN_CONTAINED_LENGTH && (a.includes(b) || b.includes(a)));

/**
 * The library items whose name resembles `name` in any language, case and accents aside (spec 5): the
 * same, or one inside the other once it is long enough to mean something. The owner sees them before
 * approving, so the library does not end up with the same thing twice.
 */
export function findSimilarNames<T extends { readonly name: LocalizedText }>(
  name: LocalizedText,
  items: readonly T[],
): T[] {
  const wanted = spellings(name);
  if (wanted.length === 0) return [];
  return items.filter((item) =>
    spellings(item.name).some((candidate) => wanted.some((spelling) => alike(spelling, candidate))),
  );
}
