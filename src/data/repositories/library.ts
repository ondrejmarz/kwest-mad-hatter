import type { Firestore } from 'firebase/firestore';

import type { LibraryReward, LibraryTask } from '../../domain/library';
import { libraryRewardsCol, libraryTasksCol } from '../paths';
import { parseLibraryReward, parseLibraryTask } from '../schemas/catalog';
import { subscribeQuery, type Subscription } from '../subscriptions';

/** The library's tasks (spec 4), inactive ones too; anyone signed in may read them. */
export const subscribeLibraryTasks = (
  db: Firestore,
  onState: (state: Subscription<readonly LibraryTask[]>) => void,
): (() => void) => subscribeQuery(libraryTasksCol(db), parseLibraryTask, onState);

/** The library's rewards, inactive ones too. */
export const subscribeLibraryRewards = (
  db: Firestore,
  onState: (state: Subscription<readonly LibraryReward[]>) => void,
): (() => void) => subscribeQuery(libraryRewardsCol(db), parseLibraryReward, onState);
