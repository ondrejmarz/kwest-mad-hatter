import { invariant } from '../../lib/invariant';
import type { Day, PlayerId, RewardId, TaskId } from '../ids';
import { reservationMembers } from '../reservation';
import type {
  RoundBidResult,
  RoundLapsedInvite,
  RoundReservationResult,
  RoundResult,
  RoundTargetedBy,
  RoundTaskResult,
} from '../roundResult';
import type { Player, Purchase, Reservation, Reward, Task } from '../types';

import type { ResolvedBid, RewardAuction } from './resolveAuctions';
import { rankReason } from './sortClaims';
import type { Claim, ClaimOutcome, DroppedReservation, Settlement } from './types';

export interface RoundResultsInput {
  /** The round being evaluated. */
  readonly day: Day;
  /** The approved players, with the coins they held before the evaluation. */
  readonly players: readonly Player[];
  readonly settlements: readonly Settlement[];
  readonly claimOutcomes: readonly ClaimOutcome[];
  readonly dropped: readonly DroppedReservation[];
  /** The reservations for the next round, the invites among them included. */
  readonly reservations: readonly Reservation[];
  readonly auctions: readonly RewardAuction[];
  readonly purchases: readonly Purchase[];
  readonly tasksById: ReadonlyMap<TaskId, Task>;
  readonly rewardsById: ReadonlyMap<RewardId, Reward>;
  readonly coinsAfter: ReadonlyMap<PlayerId, number>;
  /** How many rewards one player may win in an evening (`maxActiveRewardsPerPlayer`). */
  readonly winLimit: number;
  readonly nameOf: (playerId: PlayerId) => string;
}

/**
 * Every approved player's account of the evaluated round (spec 6): how their task settled, what
 * became of their reservation for the next round and why, the invites they let lapse, each of their
 * bids with the reason it won or lost, and the punishments that land on them. Built from the same
 * pass that decides the round, so it always matches what was written.
 */
export function buildRoundResults(input: RoundResultsInput): readonly RoundResult[] {
  const reservations = reservationResults(input.claimOutcomes, input.dropped, input.nameOf);
  const lapsed = lapsedInvites(input.reservations, input.nameOf);
  const bids = bidResults(input);
  const settlementById = new Map(input.settlements.map((s) => [s.playerId, s] as const));

  return input.players.map((player) => {
    const settlement = settlementById.get(player.id);
    invariant(settlement !== undefined, 'every approved player was settled');
    const coinsAfter = input.coinsAfter.get(player.id);
    invariant(coinsAfter !== undefined, 'every approved player has a final balance');
    return {
      playerId: player.id,
      day: input.day,
      coinsBefore: player.coins,
      coinsAfterSettlement: settlement.coins,
      coinsAfter,
      task: taskResult(player, settlement, input.tasksById),
      reservation: reservations.get(player.id) ?? null,
      lapsedInvites: lapsed.get(player.id) ?? [],
      bids: bids.get(player.id) ?? [],
      targetedBy: targetedBy(player.id, input.purchases),
    };
  });
}

/** The settled task under its catalog name, the same name the coin history records. */
function taskResult(
  player: Player,
  settlement: Settlement,
  tasksById: ReadonlyMap<TaskId, Task>,
): RoundTaskResult {
  const shared = {
    outcome: settlement.outcome,
    delta: settlement.delta,
    nominal: settlement.nominal,
  };
  const held = player.activeTask;
  if (held === null) return { ...shared, taskName: null, partnerNames: [] };
  // A task deleted while the player held it keeps the name it was taken under.
  const name = tasksById.get(held.taskId)?.name ?? held.name;
  return { ...shared, taskName: name, partnerNames: held.partnerNames };
}

/**
 * Each player's reservation outcome. A player belongs to one reservation, but should a race ever
 * leave them in two, a won claim speaks for them (the last one, like the task they are handed), and
 * otherwise the first outcome met.
 */
function reservationResults(
  outcomes: readonly ClaimOutcome[],
  dropped: readonly DroppedReservation[],
  nameOf: (playerId: PlayerId) => string,
): ReadonlyMap<PlayerId, RoundReservationResult> {
  const results = new Map<PlayerId, RoundReservationResult>();
  const record = (playerId: PlayerId, result: RoundReservationResult): void => {
    if (result.outcome === 'won' || !results.has(playerId)) results.set(playerId, result);
  };
  const rivals = new Map<Claim, number>();
  for (const { claim, winner } of outcomes) {
    if (winner !== claim) rivals.set(winner, (rivals.get(winner) ?? 0) + 1);
  }

  for (const { claim, winner } of outcomes) {
    for (const playerId of claim.playerIds) {
      const shared = {
        taskName: claim.taskName,
        partnerNames: claim.playerIds.filter((id) => id !== playerId).map(nameOf),
      };
      record(
        playerId,
        winner === claim
          ? { outcome: 'won', ...shared, rivals: rivals.get(claim) ?? 0 }
          : {
              outcome: 'lost',
              ...shared,
              winnerNames: winner.playerIds.map(nameOf),
              winnerBalance: winner.balance,
              balance: claim.balance,
              rankReason: rankReason(winner, claim),
            },
      );
    }
  }

  for (const drop of dropped) {
    const { reservation } = drop;
    switch (drop.reason) {
      case 'pairExpired': {
        const outcome = reservation.invitees.some((id) => reservation.responses[id] === 'declined')
          ? 'pairDeclined'
          : 'pairUnanswered';
        const everyone = [reservation.playerId, ...reservation.invitees];
        for (const memberId of reservationMembers(reservation)) {
          record(memberId, {
            outcome,
            taskName: reservation.taskName,
            partnerNames: everyone.filter((id) => id !== memberId).map(nameOf),
          });
        }
        break;
      }
      case 'taskGone': {
        const everyone = [reservation.playerId, ...reservation.invitees];
        for (const memberId of reservationMembers(reservation)) {
          record(memberId, {
            outcome: 'taskGone',
            taskName: reservation.taskName,
            partnerNames: everyone.filter((id) => id !== memberId).map(nameOf),
          });
        }
        break;
      }
      case 'partnerGone':
        for (const memberId of drop.memberIds) {
          record(memberId, { outcome: 'partnerGone', taskName: reservation.taskName });
        }
        break;
      case 'groupTooSmall':
        record(reservation.playerId, {
          outcome: 'groupTooSmall',
          taskName: reservation.taskName,
          count: drop.count,
          min: drop.min,
        });
        break;
      case 'groupFull':
        record(reservation.playerId, {
          outcome: 'groupFull',
          taskName: reservation.taskName,
          max: drop.max,
          balance: drop.balance,
          rankReason: drop.rankReason,
        });
        break;
    }
  }
  return results;
}

/** Invites still unanswered at evaluation lapse with it; each invitee hears which, and from whom. */
function lapsedInvites(
  reservations: readonly Reservation[],
  nameOf: (playerId: PlayerId) => string,
): ReadonlyMap<PlayerId, readonly RoundLapsedInvite[]> {
  const lapsed = new Map<PlayerId, RoundLapsedInvite[]>();
  for (const reservation of reservations) {
    for (const inviteeId of reservation.invitees) {
      if (reservation.responses[inviteeId] !== undefined) continue;
      const list = lapsed.get(inviteeId) ?? [];
      list.push({ fromName: nameOf(reservation.playerId), taskName: reservation.taskName });
      lapsed.set(inviteeId, list);
    }
  }
  return lapsed;
}

/** Each bid with its outcome, grouped by bidder, in the order the rewards were auctioned. */
function bidResults(input: RoundResultsInput): ReadonlyMap<PlayerId, readonly RoundBidResult[]> {
  const purchaseByReward = new Map(input.purchases.map((p) => [p.rewardId, p] as const));
  const byPlayer = new Map<PlayerId, RoundBidResult[]>();
  for (const auction of input.auctions) {
    const reward = input.rewardsById.get(auction.rewardId);
    invariant(reward !== undefined, 'an auctioned reward exists in the catalog');
    for (const resolved of auction.bids) {
      const list = byPlayer.get(resolved.bid.playerId) ?? [];
      list.push(
        describeBid(resolved, reward, auction, purchaseByReward.get(reward.id) ?? null, input),
      );
      byPlayer.set(resolved.bid.playerId, list);
    }
  }
  return byPlayer;
}

/**
 * One bid's outcome. A loser hears who won and for how much (the price is on the public purchase
 * anyway); the winner of a punishment hears whom it lands on and which of their picks the target
 * cap ruled out.
 */
function describeBid(
  { bid, outcome, balance }: ResolvedBid,
  reward: Reward,
  auction: RewardAuction,
  purchase: Purchase | null,
  input: RoundResultsInput,
): RoundBidResult {
  const { winner } = auction;
  const { nameOf } = input;
  const shared = { rewardName: reward.name, amount: bid.amount };
  const winnerName = winner !== null ? nameOf(winner.playerId) : null;
  const winningAmount = winner !== null ? winner.amount : null;
  switch (outcome) {
    case 'won': {
      invariant(purchase !== null, 'a won auction has its purchase');
      return {
        outcome,
        ...shared,
        description: reward.description,
        form: reward.form,
        targetNames: purchase.targetNames,
        droppedTargetNames: bid.targetIds
          .filter((id) => !purchase.targetIds.includes(id))
          .map(nameOf),
      };
    }
    case 'outbid':
      invariant(winner !== null, 'an outbid reward has a winner');
      return {
        outcome,
        ...shared,
        winnerName: nameOf(winner.playerId),
        winningAmount: winner.amount,
      };
    case 'unaffordable':
      return { outcome, ...shared, balance, winnerName, winningAmount };
    case 'limit':
      return { outcome, ...shared, limit: input.winLimit, winnerName, winningAmount };
  }
}

/** The punishments others won that land on the player: aimed at them, or at everyone but the buyer. */
function targetedBy(
  playerId: PlayerId,
  purchases: readonly Purchase[],
): readonly RoundTargetedBy[] {
  const result: RoundTargetedBy[] = [];
  for (const purchase of purchases) {
    if (purchase.buyerId === playerId) continue;
    const form = purchase.form;
    if (
      form === 'punish_all' ||
      (form === 'punish_someone' && purchase.targetIds.includes(playerId))
    ) {
      result.push({
        form,
        rewardName: purchase.rewardName,
        description: purchase.description,
        buyerName: purchase.buyerName,
      });
    }
  }
  return result;
}
