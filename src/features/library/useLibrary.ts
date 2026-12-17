import { useEffect, useState } from 'react';

import { db } from '../../data/firebase';
import { subscribeLibraryRewards, subscribeLibraryTasks } from '../../data/repositories/library';
import type { Subscription } from '../../data/subscriptions';
import type { LibraryReward, LibraryTask } from '../../domain/library';
import { useSession } from '../session';

export interface LibraryState {
  readonly tasks: Subscription<readonly LibraryTask[]>;
  readonly rewards: Subscription<readonly LibraryReward[]>;
}

/**
 * The library, live (spec 4), for whoever keeps it or picks from it. Waits for the device's account,
 * like the group's own catalog, so a read attached before sign-in is never refused for good.
 */
export function useLibrary(): LibraryState {
  const { uid } = useSession();
  const [tasks, setTasks] = useState<Subscription<readonly LibraryTask[]>>({ status: 'loading' });
  const [rewards, setRewards] = useState<Subscription<readonly LibraryReward[]>>({
    status: 'loading',
  });

  useEffect(() => {
    if (uid === null) return undefined;
    return subscribeLibraryTasks(db, setTasks);
  }, [uid]);

  useEffect(() => {
    if (uid === null) return undefined;
    return subscribeLibraryRewards(db, setRewards);
  }, [uid]);

  return { tasks, rewards };
}
