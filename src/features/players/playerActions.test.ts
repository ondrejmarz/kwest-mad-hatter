import { describe, expect, it } from 'vitest';

import { PlayerId } from '../../domain/ids';

import { playerActions } from './playerActions';

const approved = { id: PlayerId('p1'), status: 'approved' as const };
const ids = (...args: Parameters<typeof playerActions>) =>
  playerActions(...args).map((action) => action.id);

describe('playerActions', () => {
  it('offers a player someone else only the claim, and the history with public profiles', () => {
    expect(ids(approved, { mine: false, isAdmin: false, publicProfiles: false })).toEqual([
      'claim',
    ]);
    expect(ids(approved, { mine: false, isAdmin: false, publicProfiles: true })).toEqual([
      'claim',
      'history',
    ]);
  });

  it('offers the own character its history and never a claim', () => {
    expect(ids(approved, { mine: true, isAdmin: false, publicProfiles: false })).toEqual([
      'history',
    ]);
  });

  it('gives an organizer every action, in order', () => {
    expect(ids(approved, { mine: false, isAdmin: true, publicProfiles: false })).toEqual([
      'claim',
      'coins',
      'history',
      'rename',
      'access',
    ]);
  });

  it('has no claim or access for a character still waiting for approval', () => {
    const pending = { id: PlayerId('p2'), status: 'pending' as const };
    expect(ids(pending, { mine: false, isAdmin: true, publicProfiles: false })).toEqual([
      'coins',
      'history',
      'rename',
    ]);
  });

  it('leads to the player screens', () => {
    expect(
      playerActions(approved, { mine: false, isAdmin: false, publicProfiles: false })[0]?.path,
    ).toBe('/players/p1/claim');
  });
});
