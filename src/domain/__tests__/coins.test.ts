import { describe, expect, it } from 'vitest';

import { applyFloor, deriveReward, previewAdjustment } from '../coins';

describe('coins', () => {
  it('derives reward as 80 + 20 * difficulty (100 easiest, 200 hardest)', () => {
    expect(deriveReward(1)).toBe(100);
    expect(deriveReward(6)).toBe(200);
    expect(deriveReward(3)).toBe(140);
  });

  it('floors the balance only when negatives are disallowed', () => {
    expect(applyFloor(-10, true)).toBe(-10);
    expect(applyFloor(-10, false)).toBe(0);
    expect(applyFloor(5, false)).toBe(5);
  });
});

describe('previewAdjustment', () => {
  it('applies the whole change when nothing stops it', () => {
    expect(previewAdjustment(290, 50, false)).toEqual({ applied: 50, balance: 340 });
    expect(previewAdjustment(290, -30, false)).toEqual({ applied: -30, balance: 260 });
  });

  it('stops a removal at zero when the group forbids debt, and says how much really goes', () => {
    expect(previewAdjustment(20, -50, false)).toEqual({ applied: -20, balance: 0 });
  });

  it('lets a removal go into debt when the group allows it', () => {
    expect(previewAdjustment(20, -50, true)).toEqual({ applied: -50, balance: -30 });
  });
});
