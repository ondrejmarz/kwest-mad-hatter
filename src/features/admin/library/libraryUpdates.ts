import type { UpdateChoice } from '../../../data/libraryCopy';
import {
  type FieldChange,
  type LibraryReward,
  type LibraryTask,
  pendingRewardUpdates,
  pendingTaskUpdates,
} from '../../../domain/library';
import type { LocalizedText, Reward, Task } from '../../../domain/types';

/**
 * One copy in the group that the library has a newer version of (spec 4), as the updates screen
 * lists it: a task or a reward, what would change, whether the group edited it, and for a task how
 * many reservations for the next round it carries, which the evaluation would then judge by the
 * new version.
 */
export interface UpdateRow {
  readonly key: string;
  readonly kind: 'task' | 'reward';
  readonly name: LocalizedText;
  readonly changes: readonly FieldChange[];
  readonly modified: boolean;
  readonly reservations: number;
  readonly task: UpdateChoice<LibraryTask> | null;
  readonly reward: UpdateChoice<LibraryReward> | null;
}

/** Every pending update, tasks first; each list in the library's own words. */
export function updateRows(
  tasks: readonly Task[],
  rewards: readonly Reward[],
  libraryTasks: readonly LibraryTask[],
  libraryRewards: readonly LibraryReward[],
  reservationCounts: Readonly<Record<string, number>>,
): readonly UpdateRow[] {
  return [
    ...pendingTaskUpdates(tasks, libraryTasks).map(({ item, source, changes }): UpdateRow => ({
      key: `task:${item.id}`,
      kind: 'task',
      name: source.name,
      changes,
      modified: item.modified,
      reservations: reservationCounts[item.id] ?? 0,
      task: { itemId: item.id, source },
      reward: null,
    })),
    ...pendingRewardUpdates(rewards, libraryRewards).map(
      ({ item, source, changes }): UpdateRow => ({
        key: `reward:${item.id}`,
        kind: 'reward',
        name: source.name,
        changes,
        modified: item.modified,
        reservations: 0,
        task: null,
        reward: { itemId: item.id, source },
      }),
    ),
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
