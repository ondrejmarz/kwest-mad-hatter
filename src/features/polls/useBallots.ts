import { useEffect, useState } from 'react';

import { db } from '../../data/firebase';
import { subscribeBallots } from '../../data/repositories/polls';
import type { BallotDoc } from '../../data/schemas/poll';
import type { Subscription } from '../../data/subscriptions';
import type { PollId } from '../../domain/ids';
import { useSession } from '../session';

const IDLE = { status: 'loading' } as const;

/**
 * A poll's ballots while `enabled`. The rules hide them until the player has voted or the poll is
 * over (admins see them all along), so the caller enables this only then; a listener refused
 * meanwhile would never be retried.
 */
export function useBallots(pollId: PollId, enabled: boolean): Subscription<readonly BallotDoc[]> {
  const { turnus } = useSession();
  const turnusId = turnus?.id ?? null;
  const [state, setState] = useState<Subscription<readonly BallotDoc[]>>(IDLE);
  useEffect(() => {
    if (!enabled || turnusId === null) {
      setState(IDLE);
      return undefined;
    }
    return subscribeBallots(db, turnusId, pollId, setState);
  }, [enabled, turnusId, pollId]);
  return state;
}
