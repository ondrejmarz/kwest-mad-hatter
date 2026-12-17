import { describe, expect, it } from 'vitest';

import { membershipStatus, parseMembership, parseTurnus } from '../turnus';

describe('membership generations', () => {
  it('reads a role doc from before generations as generation 0', () => {
    expect(parseMembership('u', { role: 'player' })).toEqual({ role: 'player', epoch: 0 });
  });

  it('reads a turnus from before generations as generation 0', () => {
    const turnus = parseTurnus('demo', {
      name: 'Demo',
      slug: 'demo',
      currentDay: 1,
      archived: false,
      startingCoins: 10,
      failPenalty: 0,
      allowNegativeBalance: false,
      maxActiveRewardsPerPlayer: 1,
      maxActivePunishesPerPlayer: 1,
      noPickPenalty: 0,
      dayLocked: false,
      nextDayCategories: [],
      currentDayCategories: [],
    });
    expect(turnus?.memberEpoch).toBe(0);
  });

  it('counts a membership only in the current generation', () => {
    expect(membershipStatus({ role: 'admin', epoch: 2 }, 2)).toEqual({
      status: 'member',
      role: 'admin',
    });
    expect(membershipStatus({ role: 'player', epoch: 1 }, 2)).toEqual({ status: 'stale' });
    expect(membershipStatus(null, 2)).toEqual({ status: 'none' });
  });
});
