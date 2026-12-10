import { describe, expect, it } from 'vitest';

import { makeReward, makeRewardBid, makeTurnus } from '../../domain/__tests__/fixtures';

import { bidOptions } from './bidOptions';

const settings = makeTurnus({ maxActiveRewardsPerPlayer: 1 });

describe('bidOptions', () => {
  it('takes a first bid', () => {
    expect(bidOptions(makeReward(), null, 0, settings)).toEqual({
      mine: false,
      canBid: true,
      canWithdraw: false,
      reason: null,
    });
  });

  it('keeps an existing bid open to change and withdraw, even at the cap', () => {
    expect(bidOptions(makeReward(), makeRewardBid(), 1, settings)).toMatchObject({
      mine: true,
      canBid: true,
      canWithdraw: true,
    });
  });

  it('says why no bid can be placed', () => {
    expect(bidOptions(makeReward(), null, 1, settings).reason).toBe('rewards.bidLimitReached');
    expect(bidOptions(makeReward({ active: false }), null, 0, settings).reason).toBe(
      'rewards.reasonInactive',
    );
    const locked = makeTurnus({ dayLocked: true });
    expect(bidOptions(makeReward(), makeRewardBid(), 1, locked)).toMatchObject({
      canBid: false,
      canWithdraw: false,
      reason: 'rewards.bidLocked',
    });
  });
});
