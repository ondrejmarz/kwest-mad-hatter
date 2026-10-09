import { invariant } from '../../lib/invariant';
import type { PlayerId, RewardId } from '../ids';
import type { Reward, RewardBid } from '../types';

export interface AuctionWin {
  readonly rewardId: RewardId;
  readonly playerId: PlayerId;
  readonly amount: number;
}

/** What became of one bid: it won, a bid ranked ahead won, or it was skipped as unpayable or over the limit. */
export type BidOutcome = 'won' | 'outbid' | 'unaffordable' | 'limit';

export interface ResolvedBid {
  readonly bid: RewardBid;
  readonly outcome: BidOutcome;
  /** The bidder's coins when the reward came up: after the settlement, less earlier wins that evening. */
  readonly balance: number;
}

/** One reward's auction: the winning bid (null when it went unsold) and every bid in ranked order. */
export interface RewardAuction {
  readonly rewardId: RewardId;
  readonly winner: RewardBid | null;
  readonly bids: readonly ResolvedBid[];
}

export interface AuctionResult {
  readonly wins: readonly AuctionWin[];
  /** Balances after every winner has paid — folded into the players' final coins. */
  readonly coinsAfter: ReadonlyMap<PlayerId, number>;
  /** Each reward that drew a bid, in the order they were auctioned. */
  readonly auctions: readonly RewardAuction[];
}

/** The order bids on one reward are weighed in: the highest first, then the earlier, then by player id. */
export function compareBids(a: RewardBid, b: RewardBid): number {
  if (a.amount !== b.amount) return b.amount - a.amount;
  if (a.createdAt !== b.createdAt) return a.createdAt - b.createdAt;
  if (a.playerId < b.playerId) return -1;
  if (a.playerId > b.playerId) return 1;
  return 0;
}

/**
 * Resolve each reward's sealed-bid auction against the post-settlement balances (spec 8, reimagined
 * as a hidden auction). Rewards are settled in catalog order; within a reward the highest bid wins,
 * ties broken by the earlier bid and then the smaller player id. The winner must still afford it on
 * the balance left after any earlier wins that evening — otherwise it passes to the next-highest
 * affordable bidder, and stays unsold if nobody can pay. There is no escrow: bids never hold coins,
 * so a losing (or outbid) player keeps everything. A bid from a player with no balance on record
 * (not an approved player) never counts.
 *
 * A player may bid on several rewards a day but wins at most `maxPerPlayer` of them (the turnus
 * setting): once a player has won that many, their bids on later rewards pass to the next contender.
 * Every counted bid comes back with its outcome, so each bidder can be told what happened.
 */
export function resolveAuctions(
  rewards: readonly Reward[],
  bids: readonly RewardBid[],
  coins: ReadonlyMap<PlayerId, number>,
  maxPerPlayer: number,
): AuctionResult {
  const balances = new Map(coins);
  const winsByPlayer = new Map<PlayerId, number>();
  const bidsByReward = new Map<RewardId, RewardBid[]>();
  for (const bid of bids) {
    if (!balances.has(bid.playerId)) continue;
    const list = bidsByReward.get(bid.rewardId) ?? [];
    list.push(bid);
    bidsByReward.set(bid.rewardId, list);
  }

  const wins: AuctionWin[] = [];
  const auctions: RewardAuction[] = [];
  // Rewards resolve in catalog order (stable across the admin's preview and the committed write,
  // which share one input).
  for (const reward of rewards) {
    const contenders = [...(bidsByReward.get(reward.id) ?? [])].sort(compareBids);
    if (contenders.length === 0) continue;

    let winner: RewardBid | null = null;
    const resolved: ResolvedBid[] = [];
    for (const bid of contenders) {
      const balance = balances.get(bid.playerId);
      invariant(balance !== undefined, 'a counted bid comes from a player on record');
      const won = winsByPlayer.get(bid.playerId) ?? 0;
      let outcome: BidOutcome;
      if (winner !== null) {
        outcome = 'outbid';
      } else if (won >= maxPerPlayer) {
        // A player already at their daily win cap can't take another — the reward falls to the next.
        outcome = 'limit';
      } else if (balance < bid.amount) {
        outcome = 'unaffordable';
      } else {
        outcome = 'won';
        winner = bid;
        balances.set(bid.playerId, balance - bid.amount);
        winsByPlayer.set(bid.playerId, won + 1);
        wins.push({ rewardId: reward.id, playerId: bid.playerId, amount: bid.amount });
      }
      resolved.push({ bid, outcome, balance });
    }
    auctions.push({ rewardId: reward.id, winner, bids: resolved });
  }

  return { wins, coinsAfter: balances, auctions };
}
