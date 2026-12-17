import { describe, expect, it } from 'vitest';

import { PlayerId } from '../ids';
import {
  type GroupMembership,
  INVITE_LIFETIME_MS,
  inviteExpiresAt,
  isInviteCode,
  isInviteLive,
  listOrganizers,
  type OrganizerInvite,
  sortInvites,
} from '../organizers';
import type { Player } from '../types';

const NOW = 10_000_000;

const invite = (code: string, createdAt: number): OrganizerInvite => ({
  code,
  createdAt,
  expiresAt: inviteExpiresAt(createdAt),
  createdBy: 'admin',
});

const member = (uid: string, overrides: Partial<GroupMembership> = {}): GroupMembership => ({
  uid,
  role: 'admin',
  epoch: 0,
  joinedAt: 100,
  ...overrides,
});

const player = (id: string, name: string, ownerUids: readonly string[]): Player => ({
  id: PlayerId(id),
  name,
  coins: 0,
  status: 'approved',
  ownerUids,
  needsPick: false,
  activeTask: null,
});

describe('organizer invites', () => {
  it('recognizes a code shaped like an invite', () => {
    expect(isInviteCode('ABCDEFGH')).toBe(true);
    expect(isInviteCode('K7M2P9QX')).toBe(true);
    expect(isInviteCode('ABCDEFG')).toBe(false);
    expect(isInviteCode('ABCDEFGO')).toBe(false);
    expect(isInviteCode('abcdefgh')).toBe(false);
    expect(isInviteCode('ANALKA')).toBe(false);
  });

  it('live for a day from when they were made', () => {
    const made = invite('AAAAAAAA', NOW);
    expect(made.expiresAt).toBe(NOW + INVITE_LIFETIME_MS);
    expect(isInviteLive(made, NOW + INVITE_LIFETIME_MS - 1)).toBe(true);
    expect(isInviteLive(made, NOW + INVITE_LIFETIME_MS)).toBe(false);
  });

  it('lists the live ones first, each kind newest first', () => {
    const now = NOW + INVITE_LIFETIME_MS + 10;
    const expiredOld = invite('EXPIRED1', NOW - 5);
    const expiredNew = invite('EXPIRED2', NOW);
    const liveOld = invite('LIVEAAA1', NOW + 20);
    const liveNew = invite('LIVEAAA2', NOW + 30);
    expect(sortInvites([expiredOld, liveOld, expiredNew, liveNew], now).map((i) => i.code)).toEqual(
      ['LIVEAAA2', 'LIVEAAA1', 'EXPIRED2', 'EXPIRED1'],
    );
  });
});

describe('listOrganizers', () => {
  const players = [player('p1', 'Cyril', ['c-phone', 'c-pc']), player('p2', 'Bára', ['b-phone'])];

  it('names each organizer by the character their device plays, or none', () => {
    const rows = listOrganizers(
      [member('c-pc', { joinedAt: 1 }), member('stranger', { joinedAt: 2 })],
      players,
      0,
      'c-pc',
    );
    expect(rows).toEqual([
      { uid: 'c-pc', characterName: 'Cyril', joinedAt: 1, isMe: true },
      { uid: 'stranger', characterName: null, joinedAt: 2, isMe: false },
    ]);
  });

  it('leaves out players and memberships a code reset left behind', () => {
    const rows = listOrganizers(
      [
        member('b-phone', { role: 'player' }),
        member('c-phone', { epoch: 0 }),
        member('c-pc', { epoch: 1 }),
      ],
      players,
      1,
      null,
    );
    expect(rows.map((row) => row.uid)).toEqual(['c-pc']);
  });

  it('puts the longest serving first, then those without a join time by name and device', () => {
    const rows = listOrganizers(
      [
        member('zz', { joinedAt: null }),
        member('c-phone', { joinedAt: null }),
        member('b-phone', { joinedAt: null }),
        member('aa', { joinedAt: null }),
        member('late', { joinedAt: 50 }),
        member('early', { joinedAt: 5 }),
      ],
      players,
      0,
      null,
    );
    expect(rows.map((row) => row.uid)).toEqual(['early', 'late', 'aa', 'zz', 'b-phone', 'c-phone']);
  });
});
