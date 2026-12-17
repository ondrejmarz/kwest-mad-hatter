import { taskTypeKey } from '../lib/group';

import type { LibraryReward, LibraryTask } from './library';
import type { RewardForm } from './types';

/**
 * Picking items from the library (spec 4), for a new group or one that wants more. The picker works
 * on entries: an item's id and the category keys it belongs to. A task belongs to its tags and to
 * its type (solo, pair, group); a reward to its tags and to its form. A choice is a list of ids, so
 * the three ways of picking (everything, by category, one by one) all work on the same list and
 * can be combined.
 */
export interface LibraryEntry {
  readonly id: string;
  readonly keys: readonly string[];
}

/** The category key of a reward's form, set apart from real tags like a task's type keys. */
export const rewardFormKey = (form: RewardForm): string => `@form:${form}`;

export const libraryTaskEntry = (task: LibraryTask): LibraryEntry => ({
  id: task.id,
  keys: [...task.categories.map((tag) => tag.cs), taskTypeKey(task.minPlayers, task.maxPlayers)],
});

export const libraryRewardEntry = (reward: LibraryReward): LibraryEntry => ({
  id: reward.id,
  keys: [...reward.categories.map((tag) => tag.cs), rewardFormKey(reward.form)],
});

export type SelectionAction =
  | { readonly kind: 'all' }
  | { readonly kind: 'none' }
  | { readonly kind: 'category'; readonly key: string; readonly on: boolean }
  | { readonly kind: 'item'; readonly id: string; readonly on: boolean };

/**
 * The choice after one step of picking. Ticking a category adds every item in it, unticking it
 * drops them, and a single item is added or dropped on its own. An item the group already has
 * (`owned`) can't be picked again, and the result keeps the entries' order with nothing in it that
 * is no longer on offer.
 */
export function selectLibraryItems(
  entries: readonly LibraryEntry[],
  owned: ReadonlySet<string>,
  selected: readonly string[],
  action: SelectionAction,
): readonly string[] {
  const selectable = entries.filter((entry) => !owned.has(entry.id));
  const chosen = new Set(action.kind === 'none' ? [] : selected);
  const apply = (id: string, on: boolean): void => {
    if (on) chosen.add(id);
    else chosen.delete(id);
  };
  if (action.kind === 'all') {
    selectable.forEach((entry) => chosen.add(entry.id));
  } else if (action.kind === 'category') {
    selectable
      .filter((entry) => entry.keys.includes(action.key))
      .forEach((entry) => apply(entry.id, action.on));
  } else if (action.kind === 'item') {
    apply(action.id, action.on);
  }
  return selectable.filter((entry) => chosen.has(entry.id)).map((entry) => entry.id);
}

/** One category on offer: how many items it has, how many can still be picked, how many are. */
export interface LibraryCategory {
  readonly key: string;
  readonly total: number;
  readonly selectable: number;
  readonly selected: number;
}

/** Every category key among the entries, in the order they first appear, with its counts. */
export function libraryCategories(
  entries: readonly LibraryEntry[],
  owned: ReadonlySet<string>,
  selected: readonly string[],
): readonly LibraryCategory[] {
  const chosen = new Set(selected);
  const counts = new Map<string, { total: number; selectable: number; selected: number }>();
  for (const entry of entries) {
    for (const key of new Set(entry.keys)) {
      const count = counts.get(key) ?? { total: 0, selectable: 0, selected: 0 };
      count.total += 1;
      if (!owned.has(entry.id)) count.selectable += 1;
      if (chosen.has(entry.id)) count.selected += 1;
      counts.set(key, count);
    }
  }
  return [...counts].map(([key, count]) => ({ key, ...count }));
}
