import type { Reward, RewardBid, TurnusSettings } from '../../domain/types';
import type { TranslationKey } from '../../i18n/translate';

export interface BidOptions {
  /** The player already bid on this reward. */
  readonly mine: boolean;
  /** A bid can be placed or changed now. */
  readonly canBid: boolean;
  /** The own bid can be withdrawn now. */
  readonly canWithdraw: boolean;
  /** Why no bid can be placed, when none can. */
  readonly reason: TranslationKey | null;
}

/**
 * What a player can do in a reward's auction (spec 8). A player may bid on several rewards a round,
 * up to the group's cap; an existing bid can always be raised, re-targeted or withdrawn. A locked
 * round freezes the auction, withdrawals included, and an inactive reward takes no new bid.
 */
export function bidOptions(
  reward: Reward,
  bid: RewardBid | null,
  activeBidCount: number,
  settings: TurnusSettings,
): BidOptions {
  const mine = bid !== null && bid.rewardId === reward.id;
  const atBidLimit = !mine && activeBidCount >= settings.maxActiveRewardsPerPlayer;
  const reason: TranslationKey | null = settings.dayLocked
    ? 'rewards.bidLocked'
    : !reward.active
      ? 'rewards.reasonInactive'
      : atBidLimit
        ? 'rewards.bidLimitReached'
        : null;
  return {
    mine,
    canBid: reason === null,
    canWithdraw: mine && !settings.dayLocked,
    reason,
  };
}
