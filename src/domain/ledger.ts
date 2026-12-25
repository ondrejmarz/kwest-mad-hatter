import { err, ok, type Result } from '../lib/result';

import { type AdjustmentPreview, previewAdjustment } from './coins';
import type { DomainError } from './errors';
import type { Day } from './ids';
import type { ProposalKind } from './proposal';
import type { LocalizedText, RewardForm } from './types';

/**
 * A player's coin history (spec 9.1). Every coin-moving event is one signed ledger entry — a task
 * settlement, a won reward, or an admin's manual adjustment. The opening balance is deliberately
 * NOT stored: it is derived as `coins − Σ delta` (`deriveOpeningBalance`), so the history always
 * reconciles to the live balance and a player who predates the ledger needs no migration (their
 * earlier activity folds into that single opening figure). Entries are pure data; the store adds an
 * `id`, a server `createdAt` and an intra-transaction `seq` for ordering.
 */

/** The outcome of a settled task, carried on a task entry so the row can label it. */
export type LedgerTaskOutcome = 'completed' | 'failed' | 'no_task';

interface LedgerEntryShared {
  readonly day: Day;
  /** Signed: earned is positive, spent or penalised is negative. */
  readonly delta: number;
}

/** Day settlement: completing a task pays out, failing or not picking one costs. */
export interface TaskLedgerEntry extends LedgerEntryShared {
  readonly kind: 'task';
  readonly taskName: LocalizedText;
  readonly outcome: LedgerTaskOutcome;
}

/** A reward won in the evening auction — the buyer pays the winning bid. */
export interface RewardLedgerEntry extends LedgerEntryShared {
  readonly kind: 'reward';
  readonly rewardName: LocalizedText;
  readonly form: RewardForm;
}

/**
 * A manual coin change by an organizer, with the note they gave as its reason. Undoing one never
 * deletes it: a new adjustment of the opposite sign points back at it (`revertsId`) and the original
 * learns who undid it (`revertedBy`), so the history keeps both and still adds up to the balance.
 */
export interface AdjustLedgerEntry extends LedgerEntryShared {
  readonly kind: 'adjust';
  readonly note: string;
  /** The entry this one undoes. */
  readonly revertsId?: string | null;
  /** The entry that undid this one. */
  readonly revertedBy?: string | null;
}

/** Coins for a proposal the organizer approved (spec 5), in a group that pays for them. */
export interface ProposalLedgerEntry extends LedgerEntryShared {
  readonly kind: 'proposal';
  /** The item the proposal became, as the organizer approved it. */
  readonly itemName: LocalizedText;
  readonly itemKind: ProposalKind;
}

export type LedgerEntry =
  TaskLedgerEntry | RewardLedgerEntry | AdjustLedgerEntry | ProposalLedgerEntry;

/** The 2×2 summary shown above the history on a player's own card (spec 9.1). */
export interface PlayerStats {
  readonly tasksCompleted: number;
  readonly rewardsWon: number;
  readonly coinsEarned: number;
  readonly coinsSpent: number;
}

/**
 * The balance the history opens from: the live balance minus every recorded delta. For a player
 * approved after the ledger shipped this equals their starting coins; for one who predates it,
 * their pre-ledger activity is absorbed into this opening figure so the column still reconciles.
 */
export function deriveOpeningBalance(coins: number, entries: readonly LedgerEntry[]): number {
  return coins - entries.reduce((sum, entry) => sum + entry.delta, 0);
}

/**
 * The four headline stats, derived from the ledger so they never drift from the history. "Earned"
 * counts coins paid out by completed tasks and approved proposals; "spent" counts coins paid for won
 * rewards. Penalties and manual adjustments stay visible in the history but are not folded into
 * these two totals.
 */
export function derivePlayerStats(entries: readonly LedgerEntry[]): PlayerStats {
  let tasksCompleted = 0;
  let rewardsWon = 0;
  let coinsEarned = 0;
  let coinsSpent = 0;
  for (const entry of entries) {
    if (entry.kind === 'task' && entry.outcome === 'completed') {
      tasksCompleted += 1;
      coinsEarned += entry.delta;
    } else if (entry.kind === 'reward') {
      rewardsWon += 1;
      coinsSpent += -entry.delta;
    } else if (entry.kind === 'proposal') {
      coinsEarned += entry.delta;
    }
  }
  return { tasksCompleted, rewardsWon, coinsEarned, coinsSpent };
}

/** Whether the organizer may still undo this entry: an adjustment, not undone, not an undo itself. */
export function canRevert(entry: LedgerEntry): entry is AdjustLedgerEntry {
  return entry.kind === 'adjust' && !entry.revertedBy && !entry.revertsId;
}

/** Undoing an adjustment: the full opposite change asked for, and what the floor lets through. */
export interface RevertPlan extends AdjustmentPreview {
  readonly delta: number;
}

/**
 * Plans undoing an organizer's adjustment against the player's balance now (spec 9.4). It asks for
 * the opposite change, floored like any adjustment: a player who has spent a bonus since gives back
 * only what they have when the group stops at zero, and the plan says so through `applied`. Only a
 * live adjustment can be undone; an undo is never undone in turn, and a change the floor would
 * flatten to nothing (or turn around) is refused rather than recorded.
 */
export function planRevert(
  entry: LedgerEntry,
  coins: number,
  allowNegativeBalance: boolean,
): Result<RevertPlan, DomainError> {
  if (entry.kind !== 'adjust') return err({ code: 'NOT_AN_ADJUSTMENT' });
  if (entry.revertsId) return err({ code: 'ADJUSTMENT_IS_REVERT' });
  if (entry.revertedBy) return err({ code: 'ADJUSTMENT_ALREADY_REVERTED' });
  const delta = -entry.delta;
  const preview = previewAdjustment(coins, delta, allowNegativeBalance);
  // Nothing to take back when the floor flattens the change to zero. It can even turn a removal into
  // a gift, for a player left in debt from before the group stopped allowing it; undoing a bonus
  // never hands out coins.
  if (Math.sign(preview.applied) !== Math.sign(delta)) return err({ code: 'NOTHING_TO_REVERT' });
  return ok({ delta, ...preview });
}
