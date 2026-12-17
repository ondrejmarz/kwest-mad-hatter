import { CODE_ALPHABET } from '../lib/codeAlphabet';
import { byName } from '../lib/collator';

import type { Player } from './types';

/**
 * Organizers of a group (spec 2). A device becomes one by a one-time invite (or, while the group
 * still has it, the shared admin code); its membership then says `admin`. The list shows each with
 * the character its device plays, so the others can tell who is who and demote one.
 */

/** An invite is 8 characters of the unambiguous code alphabet and lives for a day. */
export const INVITE_CODE_LENGTH = 8;
export const INVITE_LIFETIME_MS = 24 * 60 * 60 * 1000;

const INVITE_CODE = new RegExp(`^[${CODE_ALPHABET}]{${INVITE_CODE_LENGTH}}$`);

/** Whether a typed code could be an invite at all (anything else is a group or admin code). */
export const isInviteCode = (code: string): boolean => INVITE_CODE.test(code);

export interface OrganizerInvite {
  readonly code: string;
  readonly createdAt: number;
  readonly expiresAt: number;
  readonly createdBy: string;
}

export const inviteExpiresAt = (now: number): number => now + INVITE_LIFETIME_MS;

export const isInviteLive = (invite: OrganizerInvite, now: number): boolean =>
  now < invite.expiresAt;

/** Unused invites as the list shows them: the live ones first, each kind newest first. */
export function sortInvites(
  invites: readonly OrganizerInvite[],
  now: number,
): readonly OrganizerInvite[] {
  return [...invites].sort(
    (a, b) =>
      Number(isInviteLive(b, now)) - Number(isInviteLive(a, now)) || b.createdAt - a.createdAt,
  );
}

/** A device's membership in a group, as the organizers and the owner read it. */
export interface GroupMembership {
  readonly uid: string;
  readonly role: 'player' | 'admin';
  readonly epoch: number;
  readonly joinedAt: number | null;
}

export interface OrganizerRow {
  readonly uid: string;
  /** The character the device plays, or `null` when it has none. */
  readonly characterName: string | null;
  readonly joinedAt: number | null;
  readonly isMe: boolean;
}

/**
 * Every organizer of the group's current membership generation (a code reset leaves the others
 * behind, and they can't act), named by the character whose `ownerUids` lists the device. Longest
 * serving first; a membership from before join times were stored goes last, by name.
 */
export function listOrganizers(
  memberships: readonly GroupMembership[],
  players: readonly Player[],
  memberEpoch: number,
  myUid: string | null,
): readonly OrganizerRow[] {
  const rows = memberships
    .filter((member) => member.role === 'admin' && member.epoch === memberEpoch)
    .map((member) => ({
      uid: member.uid,
      characterName: players.find((player) => player.ownerUids.includes(member.uid))?.name ?? null,
      joinedAt: member.joinedAt,
      isMe: member.uid === myUid,
    }));
  const byCharacter = byName<OrganizerRow>((row) => row.characterName ?? '');
  return rows.sort(
    (a, b) =>
      (a.joinedAt ?? Infinity) - (b.joinedAt ?? Infinity) ||
      byCharacter(a, b) ||
      a.uid.localeCompare(b.uid),
  );
}
