import { useEffect, useState } from 'react';

import { db } from '../../data/firebase';
import {
  subscribePunishTargetCounts,
  subscribeRewardBidCounts,
} from '../../data/repositories/rewardBids';
import type { PunishTargetCounts, RewardBidCounts } from '../../data/schemas/rewardBid';
import type { Subscription } from '../../data/subscriptions';

/**
 * The round's public auction tallies (spec 8): how many players bid on each reward, and how many
 * current bids aim at each player. Counts only, never who.
 */
export function useRewardCounts(
  turnusId: string | null,
  currentDay: number | null,
): {
  readonly counts: Readonly<Record<string, number>>;
  readonly targetCounts: Readonly<Record<string, number>>;
} {
  const [counts, setCounts] = useState<Subscription<RewardBidCounts | null>>({ status: 'loading' });
  const [targetCounts, setTargetCounts] = useState<Subscription<PunishTargetCounts | null>>({
    status: 'loading',
  });

  useEffect(() => {
    if (turnusId === null || currentDay === null) return;
    const unsubCounts = subscribeRewardBidCounts(db, turnusId, currentDay, setCounts);
    const unsubTargets = subscribePunishTargetCounts(db, turnusId, currentDay, setTargetCounts);
    return () => {
      unsubCounts();
      unsubTargets();
    };
  }, [turnusId, currentDay]);

  return {
    counts: counts.status === 'ready' && counts.data !== null ? counts.data.counts : {},
    targetCounts:
      targetCounts.status === 'ready' && targetCounts.data !== null ? targetCounts.data.counts : {},
  };
}
