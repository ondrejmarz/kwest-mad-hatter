import type { TaskClaim } from '../../data/schemas/taskClaim';
import type { Day, PlayerId, TaskId } from '../../domain/ids';
import type { LocalizedText, Reservation, ReservationResponse, Task } from '../../domain/types';

/** Which kind of pair invite: a reservation for the next round, or a pick for the current one. */
export type PairInviteKind = 'reservation' | 'today';

/** One pair invite this player is part of, as the inbox shows it. */
export interface InviteEntry {
  /** Who invites whom to what: stable while the invite lives, whatever the answer. */
  readonly key: string;
  readonly kind: PairInviteKind;
  /** Whether this player sent the invite or got it. */
  readonly role: 'sent' | 'received';
  readonly initiatorId: PlayerId;
  readonly inviteeId: PlayerId;
  readonly taskId: TaskId;
  readonly day: Day;
  /** Null when a picked task is missing from the catalog. */
  readonly taskName: LocalizedText | null;
  readonly answer: ReservationResponse | undefined;
  /**
   * When a reservation invite was made, so the same pair invited again is a new invite to its
   * sender; null for a pick, whose claim keeps no time.
   */
  readonly sentAt: number | null;
}

export interface InviteSources {
  readonly myPlayerId: PlayerId;
  readonly currentDay: Day;
  /** The player's own reservation for the next round; a pair invite when it names an invitee. */
  readonly mine: Reservation | null;
  /** The reservations that invite this player. */
  readonly received: readonly Reservation[];
  /** Same-round claims; the pair picks among them name an invitee. */
  readonly claims: readonly TaskClaim[];
  readonly tasksById: ReadonlyMap<TaskId, Task>;
}

/**
 * Every pair invite the player is part of, both kinds and both sides (spec 7): the current round's
 * picks first, since they matter now, then the reservations for the next round. An invite lasts as
 * long as what holds it: a reservation until it is cancelled or evaluated, a pick until its round
 * ends or its task is claimed anew.
 */
export function inviteEntries(sources: InviteSources): readonly InviteEntry[] {
  const { myPlayerId, currentDay, mine, received, claims, tasksById } = sources;
  const picks = claims.flatMap((claim): InviteEntry[] => {
    const inviteeId = claim.invitee;
    if (claim.day !== currentDay || inviteeId === null) return [];
    if (claim.playerId !== myPlayerId && inviteeId !== myPlayerId) return [];
    return [
      {
        key: `t:${claim.id}:${claim.playerId}:${inviteeId}`,
        kind: 'today',
        role: claim.playerId === myPlayerId ? 'sent' : 'received',
        initiatorId: claim.playerId,
        inviteeId,
        taskId: claim.taskId,
        day: claim.day,
        taskName: tasksById.get(claim.taskId)?.name ?? null,
        answer: claim.accepted ? 'accepted' : claim.declined ? 'declined' : undefined,
        sentAt: null,
      },
    ];
  });
  const reservation = (from: Reservation, inviteeId: PlayerId): InviteEntry => ({
    key: `r:${from.day}:${from.taskId}:${from.playerId}:${inviteeId}`,
    kind: 'reservation',
    role: from.playerId === myPlayerId ? 'sent' : 'received',
    initiatorId: from.playerId,
    inviteeId,
    taskId: from.taskId,
    day: from.day,
    taskName: from.taskName,
    answer: from.responses[inviteeId],
    sentAt: from.createdAt,
  });
  // A pair names its one partner; a group is reserved alone and names nobody.
  const sentInvitee = mine?.invitees[0];
  return [
    ...picks,
    ...(mine !== null && sentInvitee !== undefined ? [reservation(mine, sentInvitee)] : []),
    ...received.map((invite) => reservation(invite, myPlayerId)),
  ];
}

export interface InboxInvites {
  /** Invites waiting on this player's answer. */
  readonly waiting: readonly InviteEntry[];
  /** The rest still in play: the player's own invites, answered or not, and the ones they accepted. */
  readonly active: readonly InviteEntry[];
}

/** Splits the invites for the inbox. One the player declined is settled and drops out. */
export function sortInvites(entries: readonly InviteEntry[]): InboxInvites {
  return {
    waiting: entries.filter((entry) => entry.role === 'received' && entry.answer === undefined),
    active: entries.filter((entry) => entry.role === 'sent' || entry.answer === 'accepted'),
  };
}

/** The read-state key of the partner's answer to an invite this player sent; null until answered. */
export function answerKey(entry: InviteEntry): string | null {
  return entry.role === 'sent' && entry.answer !== undefined
    ? `${entry.key}:${entry.sentAt ?? ''}:${entry.answer}`
    : null;
}

/**
 * Who sent the reservation invites this player has accepted: accepting another one cancels those
 * pairs for both of their members (spec 7), so the player is never in two at once.
 */
export function acceptedInviterIds(entries: readonly InviteEntry[]): readonly PlayerId[] {
  return entries
    .filter(
      (entry) =>
        entry.kind === 'reservation' && entry.role === 'received' && entry.answer === 'accepted',
    )
    .map((entry) => entry.initiatorId);
}
