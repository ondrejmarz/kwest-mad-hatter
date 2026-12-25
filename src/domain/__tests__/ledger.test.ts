import { describe, expect, it } from 'vitest';

import { Day } from '../ids';
import {
  canRevert,
  deriveOpeningBalance,
  derivePlayerStats,
  type LedgerEntry,
  planRevert,
} from '../ledger';

import { loc } from './fixtures';

const task = (delta: number, outcome: 'completed' | 'failed' | 'no_task'): LedgerEntry => ({
  kind: 'task',
  day: Day(1),
  delta,
  taskName: loc('Task'),
  outcome,
});
const reward = (delta: number): LedgerEntry => ({
  kind: 'reward',
  day: Day(1),
  delta,
  rewardName: loc('Reward'),
  form: 'reward',
});
const adjust = (
  delta: number,
  note = '',
  links: { revertsId?: string | null; revertedBy?: string | null } = {},
): LedgerEntry => ({
  kind: 'adjust',
  day: Day(1),
  delta,
  note,
  ...links,
});

describe('deriveOpeningBalance', () => {
  it('is the live balance when there is no history', () => {
    expect(deriveOpeningBalance(120, [])).toBe(120);
  });

  it('is coins minus every recorded delta, so the history reconciles to the balance', () => {
    // base 0 + 150 (task) − 60 (reward) + 20 (adjust) = 110
    const entries = [task(150, 'completed'), reward(-60), adjust(20)];
    expect(deriveOpeningBalance(110, entries)).toBe(0);
  });
});

describe('derivePlayerStats', () => {
  it('counts the coins for an approved proposal as earned', () => {
    const proposal: LedgerEntry = {
      kind: 'proposal',
      day: Day(1),
      delta: 30,
      itemName: loc('Idea'),
      itemKind: 'task',
    };
    expect(derivePlayerStats([task(150, 'completed'), proposal])).toEqual({
      tasksCompleted: 1,
      rewardsWon: 0,
      coinsEarned: 180,
      coinsSpent: 0,
    });
  });

  it('counts completed tasks and their pay, and won rewards and their spend', () => {
    const entries = [
      task(150, 'completed'),
      task(-75, 'failed'),
      task(-100, 'no_task'),
      reward(-60),
      reward(-40),
      adjust(20, 'bonus'),
    ];
    expect(derivePlayerStats(entries)).toEqual({
      tasksCompleted: 1,
      rewardsWon: 2,
      coinsEarned: 150,
      coinsSpent: 100,
    });
  });

  it('is all zero for an empty ledger', () => {
    expect(derivePlayerStats([])).toEqual({
      tasksCompleted: 0,
      rewardsWon: 0,
      coinsEarned: 0,
      coinsSpent: 0,
    });
  });
});

describe('canRevert', () => {
  it('offers to undo a live adjustment, old entries without the links included', () => {
    expect(canRevert(adjust(40, 'Bonus'))).toBe(true);
    expect(canRevert(adjust(40, 'Bonus', { revertsId: null, revertedBy: null }))).toBe(true);
  });

  it('never offers it for a settlement, a reward, an undone adjustment or an undo', () => {
    expect(canRevert(task(150, 'completed'))).toBe(false);
    expect(canRevert(reward(-60))).toBe(false);
    expect(canRevert(adjust(40, 'Bonus', { revertedBy: 'e2' }))).toBe(false);
    expect(canRevert(adjust(-40, 'Vráceno: Bonus', { revertsId: 'e1' }))).toBe(false);
  });
});

describe('planRevert', () => {
  it('asks for the opposite change in full while the balance allows it', () => {
    expect(planRevert(adjust(40, 'Bonus'), 240, false)).toEqual({
      ok: true,
      value: { delta: -40, applied: -40, balance: 200 },
    });
    expect(planRevert(adjust(-30, 'Pokuta'), 230, false)).toEqual({
      ok: true,
      value: { delta: 30, applied: 30, balance: 260 },
    });
  });

  it('takes back only what is left when the group stops at zero', () => {
    expect(planRevert(adjust(50, 'Bonus'), 20, false)).toEqual({
      ok: true,
      value: { delta: -50, applied: -20, balance: 0 },
    });
  });

  it('takes back the whole bonus into debt when the group allows it', () => {
    expect(planRevert(adjust(50, 'Bonus'), 20, true)).toEqual({
      ok: true,
      value: { delta: -50, applied: -50, balance: -30 },
    });
  });

  it('refuses what the floor would flatten to nothing, or turn into a gift', () => {
    expect(planRevert(adjust(50, 'Bonus'), 0, false)).toEqual({
      ok: false,
      error: { code: 'NOTHING_TO_REVERT' },
    });
    // In debt from before the group forbade it: the floor would lift −10 to 0.
    expect(planRevert(adjust(50, 'Bonus'), -10, false)).toEqual({
      ok: false,
      error: { code: 'NOTHING_TO_REVERT' },
    });
  });

  it('refuses anything but a live adjustment', () => {
    expect(planRevert(task(150, 'completed'), 100, true)).toEqual({
      ok: false,
      error: { code: 'NOT_AN_ADJUSTMENT' },
    });
    expect(planRevert(adjust(40, 'Bonus', { revertedBy: 'e2' }), 100, true)).toEqual({
      ok: false,
      error: { code: 'ADJUSTMENT_ALREADY_REVERTED' },
    });
    expect(planRevert(adjust(-40, 'Vráceno: Bonus', { revertsId: 'e1' }), 100, true)).toEqual({
      ok: false,
      error: { code: 'ADJUSTMENT_IS_REVERT' },
    });
  });
});
