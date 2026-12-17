import { setPersistentValue } from '../../platform/storage/usePersistentState';

/** Where the task list keeps its sort and filters, per device (spec 9.2). */
export const TASK_LIST_KEYS = {
  sort: 'kwest.tasks.sort',
  category: 'kwest.tasks.category',
  availToday: 'kwest.tasks.availToday',
  availTomorrow: 'kwest.tasks.availTomorrow',
} as const;

/** Which round's tasks the list should show when another screen sends the player to it. */
export type TaskListFocus = 'currentRound' | 'nextRound';

/**
 * Sets the task list's filters to what the player can take in one round, across every category
 * (spec 7): the inbox does this before it opens the list, so "no reservation" lands on the tasks
 * open for the next round, and "no task" on those free in the current one. Sort stays as it was.
 */
export function focusTaskList(focus: TaskListFocus): void {
  setPersistentValue(TASK_LIST_KEYS.category, '');
  setPersistentValue(TASK_LIST_KEYS.availToday, focus === 'currentRound');
  setPersistentValue(TASK_LIST_KEYS.availTomorrow, focus === 'nextRound');
}
