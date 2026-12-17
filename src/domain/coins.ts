/**
 * Coin derivation (spec 5). One fixed formula, `80 + 20 * difficulty`, so the easiest task pays 100
 * and the hardest (difficulty 6) pays 200. `coinReward` can still be overridden per task in the
 * admin UI (`manualCoins`); the penalty for failing a task is a flat, turnus-wide constant
 * (`failPenalty`), the same for everyone regardless of the task, applied at settlement.
 */

export function deriveReward(difficulty: number): number {
  return 80 + difficulty * 20;
}

/** Clamps a balance to zero when the turnus forbids going negative (spec 6, step 1). */
export function applyFloor(coins: number, allowNegativeBalance: boolean): number {
  return allowNegativeBalance ? coins : Math.max(0, coins);
}

/** What a manual coin change does to a balance once the floor has had its say. */
export interface AdjustmentPreview {
  /** The change actually applied: smaller than asked when the floor stops it at zero. */
  readonly applied: number;
  readonly balance: number;
}

/**
 * The outcome of an organizer's coin change (spec 9.4), shared by the dialog's preview and the
 * transactions that write it, so what the organizer sees is exactly what gets recorded.
 */
export function previewAdjustment(
  coins: number,
  delta: number,
  allowNegativeBalance: boolean,
): AdjustmentPreview {
  const balance = applyFloor(coins + delta, allowNegativeBalance);
  return { applied: balance - coins, balance };
}
