import type { Day, PlayerId, TaskId } from './ids';
import { hasAccepted } from './reservation';
import type { ActiveTask, LocalizedText, Reservation } from './types';

/**
 * What a player hears when the other side of their pair calls it off (spec 7): an accepted pair for
 * the next round cancelled, an invite withdrawn before they answered it, or the current round's pair
 * task left by their partner, which takes it from them too.
 */
export type PairNoticeKind = 'pairCancelled' | 'inviteWithdrawn' | 'partnerLeft';

/** The player whose step ends the pair, as the notice names them. */
export interface NoticeSender {
  readonly id: PlayerId;
  readonly name: string;
}

/**
 * A notice for another player's inbox, written in the same commit that ends their pair, so it is read
 * on their next open (there is no backend to push it). The store adds a server `createdAt`.
 */
export interface PairNotice {
  readonly to: PlayerId;
  readonly kind: PairNoticeKind;
  /** The pair's round: a reservation for the next one, or a pick in the current one. */
  readonly round: 'next' | 'current';
  readonly fromPlayerId: PlayerId;
  readonly fromName: string;
  readonly taskId: TaskId;
  readonly taskName: LocalizedText;
  /** The round in which it happened. */
  readonly day: Day;
}

/**
 * Who hears about it when `sender` leaves a reservation pair for the next round (spec 7): by
 * cancelling it, reserving something else or accepting another pair. The initiator leaving tells
 * every invitee who has not declined, an accepted partner that the pair is off and a pending one that
 * the invite is. An accepted partner leaving tells the initiator; an invitee who never accepted
 * leaves nothing behind. A partner whom the replacing reservation (`next`) invites to the same task
 * again loses nothing and hears nothing.
 */
export function reservationLeftNotices(
  reservation: Reservation,
  sender: NoticeSender,
  day: Day,
  next: Reservation | null = null,
): readonly PairNotice[] {
  const notice = (to: PlayerId, kind: PairNoticeKind): PairNotice => ({
    to,
    kind,
    round: 'next',
    fromPlayerId: sender.id,
    fromName: sender.name,
    taskId: reservation.taskId,
    taskName: reservation.taskName,
    day,
  });
  if (reservation.playerId !== sender.id) {
    return hasAccepted(reservation, sender.id)
      ? [notice(reservation.playerId, 'pairCancelled')]
      : [];
  }
  const invitedAgain = (inviteeId: PlayerId): boolean =>
    next !== null && next.taskId === reservation.taskId && next.invitees.includes(inviteeId);
  return reservation.invitees.flatMap((inviteeId) => {
    const answer = reservation.responses[inviteeId];
    if (answer === 'declined' || invitedAgain(inviteeId)) return [];
    return [notice(inviteeId, answer === 'accepted' ? 'pairCancelled' : 'inviteWithdrawn')];
  });
}

/** The partner a current-round pair task leaves behind hears that it is gone (spec 7). */
export function partnerLeftNotice(
  to: PlayerId,
  sender: NoticeSender,
  task: ActiveTask,
  day: Day,
): PairNotice {
  return {
    to,
    kind: 'partnerLeft',
    round: 'current',
    fromPlayerId: sender.id,
    fromName: sender.name,
    taskId: task.taskId,
    taskName: task.name,
    day,
  };
}

/** The parts of a current-round pick a notice about it needs. */
export interface PickInvite {
  readonly playerId: PlayerId;
  readonly taskId: TaskId;
  readonly invitee: PlayerId | null;
  readonly accepted: boolean;
  readonly declined: boolean;
}

/**
 * The invitee of a current-round pick hears when its sender calls it off before they answered
 * (spec 7). An answered pick, a solo one, or one called off by anyone else tells nobody.
 */
export function pickWithdrawnNotices(
  pick: PickInvite,
  sender: NoticeSender,
  taskName: LocalizedText,
  day: Day,
): readonly PairNotice[] {
  if (pick.invitee === null || pick.playerId !== sender.id) return [];
  if (pick.accepted || pick.declined) return [];
  return [
    {
      to: pick.invitee,
      kind: 'inviteWithdrawn',
      round: 'current',
      fromPlayerId: sender.id,
      fromName: sender.name,
      taskId: pick.taskId,
      taskName,
      day,
    },
  ];
}
