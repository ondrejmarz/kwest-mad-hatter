import type { Day, PlayerId } from './ids';
import type { LocalizedText, RewardForm } from './types';

/**
 * A player's account of one evaluated round (spec 6). Day evaluation deletes the reservations and
 * bids it explains, so it is built while they still exist and stored as is: every outcome is spelled
 * out with its names, amounts and balances, and a view shows it without reconstructing anything
 * from other documents. It holds the player's secret reservation and bids, so only they and the
 * admins ever read it. A losing bidder learns the winner and the winning amount (the price is on the
 * public purchase anyway); a winner never learns who lost to them, only how many did.
 */
export interface RoundResult {
  readonly playerId: PlayerId;
  /** The round that was evaluated. */
  readonly day: Day;
  readonly coinsBefore: number;
  /** After the task settlement: the balance the bids were checked against. */
  readonly coinsAfterSettlement: number;
  /** After the auction too: the balance the poorer rule ranked on and the next round starts with. */
  readonly coinsAfter: number;
  readonly task: RoundTaskResult;
  /** What became of the player's reservation for the next round; null when they had none. */
  readonly reservation: RoundReservationResult | null;
  /** Pair invites the player never answered, which lapsed at evaluation. */
  readonly lapsedInvites: readonly RoundLapsedInvite[];
  /** Every bid the player placed, in the order the rewards were auctioned. */
  readonly bids: readonly RoundBidResult[];
  /** Punishments others won that land on the player. */
  readonly targetedBy: readonly RoundTargetedBy[];
}

/** How the task the player held in the evaluated round was settled. */
export interface RoundTaskResult {
  readonly outcome: 'completed' | 'failed' | 'no_task';
  /** Null when the player held no task. */
  readonly taskName: LocalizedText | null;
  readonly partnerNames: readonly string[];
  /** The coins that actually moved, after the balance floor. */
  readonly delta: number;
  /** What the rule asked for before the floor: the task's reward, or a penalty as a negative number. */
  readonly nominal: number;
}

/**
 * Why one claim was ranked ahead of another (spec 6): it had fewer coins once the round was settled
 * and auctioned, the same coins but an earlier reservation, or the fixed order of a full tie.
 */
export type RankReason = 'poorer' | 'earlier' | 'order';

export type RoundReservationResult =
  | {
      readonly outcome: 'won';
      readonly taskName: LocalizedText;
      readonly partnerNames: readonly string[];
      /** How many other claims wanted the same task; a count only, never who. */
      readonly rivals: number;
    }
  | {
      readonly outcome: 'lost';
      readonly taskName: LocalizedText;
      readonly partnerNames: readonly string[];
      readonly winnerNames: readonly string[];
      /** The winning claim's final balance (a pair ranks on its poorer member). */
      readonly winnerBalance: number;
      /** This claim's ranking balance. */
      readonly balance: number;
      readonly rankReason: RankReason;
    }
  | {
      /** A pair whose partner never answered the invite. */
      readonly outcome: 'pairUnanswered';
      readonly taskName: LocalizedText;
      readonly partnerNames: readonly string[];
    }
  | {
      /** A pair whose partner declined the invite. */
      readonly outcome: 'pairDeclined';
      readonly taskName: LocalizedText;
      readonly partnerNames: readonly string[];
    }
  | {
      /** A pair whose partner's character an organizer deleted after it was reserved. */
      readonly outcome: 'partnerGone';
      readonly taskName: LocalizedText;
    }
  | {
      /** A task an organizer deleted after it was reserved. */
      readonly outcome: 'taskGone';
      readonly taskName: LocalizedText;
      readonly partnerNames: readonly string[];
    }
  | {
      /** A group that drew fewer reservers than it needs. */
      readonly outcome: 'groupTooSmall';
      readonly taskName: LocalizedText;
      readonly count: number;
      readonly min: number;
    }
  | {
      /** A group with more reservers than seats, where this player did not get one. */
      readonly outcome: 'groupFull';
      readonly taskName: LocalizedText;
      readonly max: number;
      readonly balance: number;
      /** Why the last seated reserver ranked ahead of this one. */
      readonly rankReason: RankReason;
    };

export interface RoundLapsedInvite {
  readonly fromName: string;
  readonly taskName: LocalizedText;
}

export type RoundBidResult =
  | {
      readonly outcome: 'won';
      readonly rewardName: LocalizedText;
      readonly description: LocalizedText;
      readonly form: RewardForm;
      readonly amount: number;
      /** Who a won `punish_someone` lands on; empty for the other forms. */
      readonly targetNames: readonly string[];
      /** Picks the target cap ruled out, replaced by other players (spec 8). */
      readonly droppedTargetNames: readonly string[];
    }
  | {
      /** A higher bid, or the same bid placed earlier, took the reward. */
      readonly outcome: 'outbid';
      readonly rewardName: LocalizedText;
      readonly amount: number;
      readonly winnerName: string;
      readonly winningAmount: number;
    }
  | {
      /** The bid was more than the player had when the reward came up. */
      readonly outcome: 'unaffordable';
      readonly rewardName: LocalizedText;
      readonly amount: number;
      /** The coins the bid was checked against: after the settlement, less earlier wins. */
      readonly balance: number;
      /** Null when nobody could pay and the reward went unsold. */
      readonly winnerName: string | null;
      readonly winningAmount: number | null;
    }
  | {
      /** The player had already won as many rewards as one evening allows. */
      readonly outcome: 'limit';
      readonly rewardName: LocalizedText;
      readonly amount: number;
      readonly limit: number;
      readonly winnerName: string | null;
      readonly winningAmount: number | null;
    };

/** A punishment someone else won that lands on the player: aimed at them, or at everyone. */
export interface RoundTargetedBy {
  readonly form: 'punish_someone' | 'punish_all';
  readonly rewardName: LocalizedText;
  readonly description: LocalizedText;
  readonly buyerName: string;
}
