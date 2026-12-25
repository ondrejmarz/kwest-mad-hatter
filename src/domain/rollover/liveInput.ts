import type { PlayerId, TaskId } from '../ids';
import { reservationMembers } from '../reservation';
import type { Reservation, RewardBid } from '../types';

/** A pair that lost a member to a deleted character: it lapses for those still in it. */
export interface PartnerGone {
  readonly reservation: Reservation;
  /** Its confirmed members who still play, the ones to tell. */
  readonly memberIds: readonly PlayerId[];
}

export interface LiveInput {
  /** The reservations that can still compete: their task exists and all their people still play. */
  readonly reservations: readonly Reservation[];
  /** The reservations whose task an organizer deleted meanwhile: they lapse, and say why. */
  readonly taskGone: readonly Reservation[];
  /** The pairs an organizer deleted a member of meanwhile: they lapse, and say why. */
  readonly partnerGone: readonly PartnerGone[];
  readonly rewardBids: readonly RewardBid[];
}

/**
 * The round's reservations and bids as they can still play out (spec 9.4). An organizer may delete a
 * task, a reward or a character with no device while the round runs, so nothing in the evaluation
 * may hang on what is gone. A reservation that names a deleted character, as its reserver or its
 * invitee, lapses for the pair's members who remain (an unanswered invitee was never a member, and
 * a group has none but its reserver). Otherwise a reservation of a deleted task lapses with that
 * reason. A deleted character's bids are dropped and a deleted target leaves a bid's picks. Bids on
 * a deleted reward need nothing: the auction walks only the rewards that exist.
 */
export function liveInput(
  reservations: readonly Reservation[],
  rewardBids: readonly RewardBid[],
  playerIds: ReadonlySet<PlayerId>,
  taskIds: ReadonlySet<TaskId>,
): LiveInput {
  const live: Reservation[] = [];
  const taskGone: Reservation[] = [];
  const partnerGone: PartnerGone[] = [];
  for (const reservation of reservations) {
    const people = [reservation.playerId, ...reservation.invitees];
    if (people.every((id) => playerIds.has(id))) {
      if (taskIds.has(reservation.taskId)) live.push(reservation);
      else taskGone.push(reservation);
      continue;
    }
    const memberIds = reservationMembers(reservation).filter((id) => playerIds.has(id));
    if (memberIds.length > 0) partnerGone.push({ reservation, memberIds });
  }
  return {
    reservations: live,
    taskGone,
    partnerGone,
    rewardBids: rewardBids
      .filter((bid) => playerIds.has(bid.playerId))
      .map((bid) =>
        bid.targetIds.every((id) => playerIds.has(id))
          ? bid
          : { ...bid, targetIds: bid.targetIds.filter((id) => playerIds.has(id)) },
      ),
  };
}
