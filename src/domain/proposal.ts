import { err, ok, type Result } from '../lib/result';

import { deriveReward } from './coins';
import type { DomainError } from './errors';
import type { Day, PlayerId } from './ids';
import type { ProposalLedgerEntry } from './ledger';
import type { RewardContent, TaskContent } from './library';
import type { LocalizedText, Player, ProposedBy, RewardForm } from './types';

/**
 * Players' proposals for their group (spec 5). A character may have up to three waiting at once,
 * each in a slot of its own (`{playerId}_{slot}`), so the rules can hold the limit without a query.
 * A proposal is never edited: a player who wants it different withdraws it and writes a new one. An
 * organizer approves it, possibly after editing it, which makes it a task or reward of the group, or
 * turns it down with a reason; either way the player hears about it.
 */

export const MAX_PENDING_PROPOSALS = 3;
export const MAX_PROPOSAL_NAME_LENGTH = 80;
export const MAX_PROPOSAL_DESCRIPTION_LENGTH = 1000;
export const MAX_PROPOSAL_CATEGORIES = 10;
export const MAX_PROPOSAL_PLAYERS = 20;
export const MAX_PROPOSAL_DIFFICULTY = 6;
export const MAX_PROPOSAL_PRICE = 100000;
export const MAX_REASON_LENGTH = 200;

export type ProposalKind = 'task' | 'reward';

/** A proposed task: what the organizer's form asks, less the coins, which follow the difficulty. */
export interface TaskProposalFields {
  readonly kind: 'task';
  readonly name: LocalizedText;
  readonly description: LocalizedText;
  readonly categories: readonly LocalizedText[];
  readonly difficulty: number;
  readonly minPlayers: number;
  readonly maxPlayers: number;
}

/** A proposed reward. Only a punishment for some players has a target range; others have 0 to 0. */
export interface RewardProposalFields {
  readonly kind: 'reward';
  readonly name: LocalizedText;
  readonly description: LocalizedText;
  readonly categories: readonly LocalizedText[];
  readonly price: number;
  readonly form: RewardForm;
  readonly minTargets: number;
  readonly maxTargets: number;
}

/** What a player sends. The texts carry the language the player writes in; the rest stay blank. */
export type ProposalDraft = TaskProposalFields | RewardProposalFields;

interface ProposalMeta {
  readonly id: string;
  readonly playerId: PlayerId;
  readonly playerName: string;
  readonly createdAt: number;
}

export type TaskProposal = TaskProposalFields & ProposalMeta;
export type RewardProposal = RewardProposalFields & ProposalMeta;
export type Proposal = TaskProposal | RewardProposal;

/** The id of a player's proposal in one of their slots. */
export const proposalId = (playerId: PlayerId, slot: number): string => `${playerId}_${slot}`;

/**
 * The first of the player's slots no waiting proposal holds, or null while all of them wait on the
 * organizer: a further proposal has to wait until one is decided or withdrawn.
 */
export function freeProposalSlot(playerId: PlayerId, waitingIds: readonly string[]): number | null {
  for (let slot = 0; slot < MAX_PENDING_PROPOSALS; slot += 1) {
    if (!waitingIds.includes(proposalId(playerId, slot))) return slot;
  }
  return null;
}

const trimText = (text: LocalizedText): LocalizedText => ({
  cs: text.cs.trim(),
  en: text.en.trim(),
  de: text.de.trim(),
});
const longest = (text: LocalizedText): number =>
  Math.max(text.cs.length, text.en.length, text.de.length);
const isCount = (value: number, min: number, max: number): boolean =>
  Number.isInteger(value) && value >= min && value <= max;

/**
 * Checks a proposal before it is sent (spec 5), the same bounds the rules hold it to: a name in at
 * least one language, texts of a sane length, a difficulty and a size the game knows, a price of no
 * fewer than 0 coins, and targets only where the form takes them. Returns it with its texts trimmed.
 */
export function validateProposalDraft(draft: ProposalDraft): Result<ProposalDraft, DomainError> {
  const name = trimText(draft.name);
  const description = trimText(draft.description);
  if (longest(name) === 0) return err({ code: 'PROPOSAL_NAME_REQUIRED' });
  if (longest(name) > MAX_PROPOSAL_NAME_LENGTH) {
    return err({ code: 'PROPOSAL_TOO_LONG', max: MAX_PROPOSAL_NAME_LENGTH });
  }
  if (longest(description) > MAX_PROPOSAL_DESCRIPTION_LENGTH) {
    return err({ code: 'PROPOSAL_TOO_LONG', max: MAX_PROPOSAL_DESCRIPTION_LENGTH });
  }
  if (draft.categories.length > MAX_PROPOSAL_CATEGORIES) return err({ code: 'PROPOSAL_INVALID' });
  if (draft.kind === 'task') {
    const valid =
      isCount(draft.difficulty, 1, MAX_PROPOSAL_DIFFICULTY) &&
      isCount(draft.minPlayers, 1, MAX_PROPOSAL_PLAYERS) &&
      isCount(draft.maxPlayers, draft.minPlayers, MAX_PROPOSAL_PLAYERS);
    return valid ? ok({ ...draft, name, description }) : err({ code: 'PROPOSAL_INVALID' });
  }
  if (!isCount(draft.price, 0, MAX_PROPOSAL_PRICE)) return err({ code: 'PROPOSAL_PRICE_INVALID' });
  const targets =
    draft.form === 'punish_someone'
      ? isCount(draft.minTargets, 1, MAX_PROPOSAL_PLAYERS) &&
        isCount(draft.maxTargets, draft.minTargets, MAX_PROPOSAL_PLAYERS)
      : draft.minTargets === 0 && draft.maxTargets === 0;
  return targets ? ok({ ...draft, name, description }) : err({ code: 'PROPOSAL_INVALID' });
}

/**
 * The task a proposal describes, as the organizer's form opens on it: coins by the formula, since a
 * player proposes no coins.
 */
export const proposedTask = (proposal: TaskProposalFields): TaskContent => ({
  name: proposal.name,
  description: proposal.description,
  categories: proposal.categories,
  difficulty: proposal.difficulty,
  minPlayers: proposal.minPlayers,
  maxPlayers: proposal.maxPlayers,
  coinReward: deriveReward(proposal.difficulty),
});

/** The reward a proposal describes, as the organizer's form opens on it. */
export const proposedReward = (proposal: RewardProposalFields): RewardContent => ({
  name: proposal.name,
  description: proposal.description,
  categories: proposal.categories,
  price: proposal.price,
  form: proposal.form,
  minTargets: proposal.minTargets,
  maxTargets: proposal.maxTargets,
});

/**
 * The author an item an organizer makes remembers: their own approved character, or none when they
 * play no character here.
 */
export const authorOf = (player: Player | null): ProposedBy | null =>
  player !== null && player.status === 'approved'
    ? { playerId: player.id, playerName: player.name }
    : null;

/** The author an approved item remembers, so the group can tell whose idea it was. */
export const proposedByOf = (proposal: Proposal): ProposedBy => ({
  playerId: proposal.playerId,
  playerName: proposal.playerName,
});

/**
 * What the player finds in their inbox once their proposal is decided (spec 5): the item it became
 * or the one that was turned down, the coins it brought and the organizer's reason. The store adds a
 * server `createdAt`; the path names the player.
 */
export interface ProposalNotice {
  readonly kind: 'proposalApproved' | 'proposalRejected';
  readonly proposalId: string;
  readonly itemKind: ProposalKind;
  readonly itemName: LocalizedText;
  readonly reason: string;
  readonly coins: number;
  /** The round in which it was decided. */
  readonly day: Day;
}

/** An approval, written in one commit: the author on the item, the coins and the notice. */
export interface ApprovalPlan {
  readonly proposedBy: ProposedBy;
  /** The coins the author is paid for it; 0 while the group pays nothing. */
  readonly coins: number;
  /** The author's coin history entry, only when they are paid. */
  readonly entry: ProposalLedgerEntry | null;
  readonly notice: ProposalNotice;
}

/**
 * Approving a proposal (spec 5) as the item `itemName` the organizer settled on. A group that pays
 * for approved proposals (`proposalReward` above 0) pays the author that much, with an entry of its
 * own in their coin history; adding coins never needs the floor.
 */
export function planApproval(
  proposal: Proposal,
  itemName: LocalizedText,
  proposalReward: number,
  day: Day,
): ApprovalPlan {
  const coins = Math.max(0, proposalReward);
  return {
    proposedBy: proposedByOf(proposal),
    coins,
    entry:
      coins > 0 ? { kind: 'proposal', day, delta: coins, itemName, itemKind: proposal.kind } : null,
    notice: {
      kind: 'proposalApproved',
      proposalId: proposal.id,
      itemKind: proposal.kind,
      itemName,
      reason: '',
      coins,
      day,
    },
  };
}

/** A reason for turning something down: required, short, trimmed. */
export function validateReason(reason: string): Result<string, DomainError> {
  const trimmed = reason.trim();
  if (trimmed.length === 0) return err({ code: 'REASON_REQUIRED' });
  if (trimmed.length > MAX_REASON_LENGTH) {
    return err({ code: 'REASON_TOO_LONG', max: MAX_REASON_LENGTH });
  }
  return ok(trimmed);
}

/** Turning a proposal down (spec 5): the notice that tells the author why. */
export function planRejection(
  proposal: Proposal,
  reason: string,
  day: Day,
): Result<ProposalNotice, DomainError> {
  const checked = validateReason(reason);
  if (!checked.ok) return checked;
  return ok({
    kind: 'proposalRejected',
    proposalId: proposal.id,
    itemKind: proposal.kind,
    itemName: proposal.name,
    reason: checked.value,
    coins: 0,
    day,
  });
}
