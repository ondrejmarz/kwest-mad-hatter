import type { UpdateChoice } from '../../../data/libraryCopy';
import {
  type FieldChange,
  type LibraryReward,
  type LibraryTask,
  type LibraryUpdate,
  pendingRewardUpdates,
  pendingTaskUpdates,
  restorableRewards,
  restorableTasks,
} from '../../../domain/library';
import type { LocalizedText, Reward, Task } from '../../../domain/types';

/**
 * One copy in the group the updates screen lists (spec 4): one the library has a newer version of,
 * or one the group edited that can go back to the library's version (`restore`). A task or a
 * reward, what would change, whether the group edited it, and for a task how many reservations for
 * the next round it carries, which the evaluation would then judge by the library's version.
 */
export interface UpdateRow {
  readonly key: string;
  readonly kind: 'task' | 'reward';
  readonly restore: boolean;
  readonly name: LocalizedText;
  readonly changes: readonly FieldChange[];
  readonly modified: boolean;
  readonly reservations: number;
  readonly task: UpdateChoice<LibraryTask> | null;
  readonly reward: UpdateChoice<LibraryReward> | null;
}

const taskRow =
  (restore: boolean, reservationCounts: Readonly<Record<string, number>>) =>
  ({ item, source, changes }: LibraryUpdate<Task, LibraryTask>): UpdateRow => ({
    key: `task:${item.id}`,
    kind: 'task',
    restore,
    name: source.name,
    changes,
    modified: item.modified,
    reservations: reservationCounts[item.id] ?? 0,
    task: { itemId: item.id, source },
    reward: null,
  });

const rewardRow =
  (restore: boolean) =>
  ({ item, source, changes }: LibraryUpdate<Reward, LibraryReward>): UpdateRow => ({
    key: `reward:${item.id}`,
    kind: 'reward',
    restore,
    name: source.name,
    changes,
    modified: item.modified,
    reservations: 0,
    task: null,
    reward: { itemId: item.id, source },
  });

/**
 * Every pending update, then every edited copy that can be restored; tasks first in each, and each
 * in the library's own words.
 */
export function updateRows(
  tasks: readonly Task[],
  rewards: readonly Reward[],
  libraryTasks: readonly LibraryTask[],
  libraryRewards: readonly LibraryReward[],
  reservationCounts: Readonly<Record<string, number>>,
): readonly UpdateRow[] {
  return [
    ...pendingTaskUpdates(tasks, libraryTasks).map(taskRow(false, reservationCounts)),
    ...pendingRewardUpdates(rewards, libraryRewards).map(rewardRow(false)),
    ...restorableTasks(tasks, libraryTasks).map(taskRow(true, reservationCounts)),
    ...restorableRewards(rewards, libraryRewards).map(rewardRow(true)),
  ];
}

/** The choices to write for some rows: their tasks and their rewards. */
export function choicesOf(rows: readonly UpdateRow[]): {
  readonly tasks: readonly UpdateChoice<LibraryTask>[];
  readonly rewards: readonly UpdateChoice<LibraryReward>[];
} {
  return {
    tasks: rows.flatMap((row) => (row.task === null ? [] : [row.task])),
    rewards: rows.flatMap((row) => (row.reward === null ? [] : [row.reward])),
  };
}
