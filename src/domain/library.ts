import { deriveReward } from './coins';
import type { RewardId, TaskId } from './ids';
import type { ItemSource, LocalizedText, Reward, RewardForm, Task } from './types';

/**
 * The library (spec 4): the tasks and rewards the app owner keeps for every group. A group never
 * points at them; it takes a copy, which remembers its source and the version it was taken at. A
 * newer version in the library is only ever offered to the group, never pushed into it.
 */

/** What a task says, the part the library manages. The group's own state stays out of it. */
export interface TaskContent {
  readonly name: LocalizedText;
  readonly description: LocalizedText;
  readonly categories: readonly LocalizedText[];
  readonly difficulty: number;
  readonly minPlayers: number;
  readonly maxPlayers: number;
  readonly coinReward: number;
}

/** What a reward says, the part the library manages. */
export interface RewardContent {
  readonly name: LocalizedText;
  readonly description: LocalizedText;
  readonly categories: readonly LocalizedText[];
  readonly price: number;
  readonly form: RewardForm;
  readonly minTargets: number;
  readonly maxTargets: number;
}

export interface LibraryTask extends TaskContent {
  readonly id: TaskId;
  /** Coins set by hand. Otherwise a copy's coins follow the formula. */
  readonly manualCoins: boolean;
  readonly active: boolean;
  /** Starts at 1, and every edit in the library adds one. */
  readonly version: number;
}

export interface LibraryReward extends RewardContent {
  readonly id: RewardId;
  readonly exclusivePerDay: boolean;
  readonly active: boolean;
  readonly version: number;
}

/** A group task as it is stored: the pure task plus whether its coins were set by hand. */
export interface StoredTask extends Task {
  readonly manualCoins: boolean;
}

/** The version a library item has after it is saved: 1 when new, one more on every edit. */
export const nextLibraryVersion = (current: number | null): number =>
  current === null ? 1 : current + 1;

/** The coins a copy of a library task pays: set by hand, or by the formula. */
export const libraryCoins = (source: LibraryTask): number =>
  source.manualCoins ? source.coinReward : deriveReward(source.difficulty);

const taskContent = (source: LibraryTask): TaskContent => ({
  name: source.name,
  description: source.description,
  categories: source.categories,
  difficulty: source.difficulty,
  minPlayers: source.minPlayers,
  maxPlayers: source.maxPlayers,
  coinReward: libraryCoins(source),
});

const rewardContent = (source: RewardContent): RewardContent => ({
  name: source.name,
  description: source.description,
  categories: source.categories,
  price: source.price,
  form: source.form,
  minTargets: source.minTargets,
  maxTargets: source.maxTargets,
});

const fromLibrary = (sourceId: string, version: number): ItemSource => ({
  origin: 'library',
  sourceId,
  sourceVersion: version,
  modified: false,
});

/** A group's copy of a library task: the same id, fresh for the group, tied to its source. */
export function copyLibraryTask(source: LibraryTask): StoredTask {
  return {
    id: source.id,
    ...taskContent(source),
    manualCoins: source.manualCoins,
    usedByPlayerIds: [],
    active: true,
    proposedBy: null,
    ...fromLibrary(source.id, source.version),
  };
}

/** A group's copy of a library reward: the same id, tied to its source. */
export function copyLibraryReward(source: LibraryReward): Reward {
  return {
    id: source.id,
    ...rewardContent(source),
    exclusivePerDay: source.exclusivePerDay,
    active: true,
    proposedBy: null,
    ...fromLibrary(source.id, source.version),
  };
}

/**
 * Another group's task, taken over by a new group: everything stays, its tie to the library
 * included, except who has done it and whose proposal it was, which belong to the old group's
 * players.
 */
export const copyGroupTask = <T extends Task>(task: T): T => ({
  ...task,
  usedByPlayerIds: [],
  proposedBy: null,
});

/** Another group's reward, taken over by a new group: all but whose proposal it was. */
export const copyGroupReward = <T extends Reward>(reward: T): T => ({
  ...reward,
  proposedBy: null,
});

/** A size or a punishment's number of targets. */
export interface Range {
  readonly min: number;
  readonly max: number;
}

/** One field a library update would change, with the group's value and the library's. */
export type FieldChange =
  | {
      readonly field: 'name' | 'description';
      readonly before: LocalizedText;
      readonly after: LocalizedText;
    }
  | {
      readonly field: 'categories';
      readonly before: readonly LocalizedText[];
      readonly after: readonly LocalizedText[];
    }
  | {
      readonly field: 'difficulty' | 'coins' | 'price';
      readonly before: number;
      readonly after: number;
    }
  | { readonly field: 'size' | 'targets'; readonly before: Range; readonly after: Range }
  | { readonly field: 'form'; readonly before: RewardForm; readonly after: RewardForm };

const sameText = (a: LocalizedText, b: LocalizedText): boolean =>
  a.cs === b.cs && a.en === b.en && a.de === b.de;

const sameTexts = (a: readonly LocalizedText[], b: readonly LocalizedText[]): boolean =>
  a.length === b.length && a.every((text, index) => sameText(text, b[index] as LocalizedText));

const sameRange = (a: Range, b: Range): boolean => a.min === b.min && a.max === b.max;

/** The fields every item shares: name, description, categories. */
function textChanges(
  before: Pick<TaskContent, 'name' | 'description' | 'categories'>,
  after: Pick<TaskContent, 'name' | 'description' | 'categories'>,
): FieldChange[] {
  const changes: FieldChange[] = [];
  if (!sameText(before.name, after.name)) {
    changes.push({ field: 'name', before: before.name, after: after.name });
  }
  if (!sameText(before.description, after.description)) {
    changes.push({ field: 'description', before: before.description, after: after.description });
  }
  if (!sameTexts(before.categories, after.categories)) {
    changes.push({ field: 'categories', before: before.categories, after: after.categories });
  }
  return changes;
}

/** How one task's content differs from another's, field by field, in a fixed order. */
export function diffTaskContent(before: TaskContent, after: TaskContent): readonly FieldChange[] {
  const changes = textChanges(before, after);
  if (before.difficulty !== after.difficulty) {
    changes.push({ field: 'difficulty', before: before.difficulty, after: after.difficulty });
  }
  if (before.coinReward !== after.coinReward) {
    changes.push({ field: 'coins', before: before.coinReward, after: after.coinReward });
  }
  const beforeSize = { min: before.minPlayers, max: before.maxPlayers };
  const afterSize = { min: after.minPlayers, max: after.maxPlayers };
  if (!sameRange(beforeSize, afterSize)) {
    changes.push({ field: 'size', before: beforeSize, after: afterSize });
  }
  return changes;
}

/** How one reward's content differs from another's, field by field, in a fixed order. */
export function diffRewardContent(
  before: RewardContent,
  after: RewardContent,
): readonly FieldChange[] {
  const changes = textChanges(before, after);
  if (before.price !== after.price) {
    changes.push({ field: 'price', before: before.price, after: after.price });
  }
  if (before.form !== after.form) {
    changes.push({ field: 'form', before: before.form, after: after.form });
  }
  const beforeTargets = { min: before.minTargets, max: before.maxTargets };
  const afterTargets = { min: after.minTargets, max: after.maxTargets };
  if (!sameRange(beforeTargets, afterTargets)) {
    changes.push({ field: 'targets', before: beforeTargets, after: afterTargets });
  }
  return changes;
}

/**
 * What taking the library's version would change in a group's copy (spec 4): name, description,
 * categories, then difficulty, coins and size for a task, or price, form and targets for a reward.
 * A task's coins are compared as the copy would get them.
 */
export function diffLibraryItem(copy: Task, source: LibraryTask): readonly FieldChange[];
export function diffLibraryItem(copy: Reward, source: LibraryReward): readonly FieldChange[];
export function diffLibraryItem(
  copy: Task | Reward,
  source: LibraryTask | LibraryReward,
): readonly FieldChange[] {
  return 'difficulty' in source
    ? diffTaskContent(copy as Task, taskContent(source))
    : diffRewardContent(copy as Reward, source);
}

/** What a library update writes over a group's task: the library's content, version and coins. */
export interface TaskUpdate extends TaskContent {
  readonly manualCoins: boolean;
  readonly sourceVersion: number;
  readonly modified: false;
}

/** What a library update writes over a group's reward. */
export interface RewardUpdate extends RewardContent {
  readonly sourceVersion: number;
  readonly modified: false;
}

/**
 * Taking the library's version of a task. Whether it is on in the group, and who has done it, stay
 * the group's. A player doing it right now keeps the snapshot on their active task.
 */
export const taskUpdateFromLibrary = (source: LibraryTask): TaskUpdate => ({
  ...taskContent(source),
  manualCoins: source.manualCoins,
  sourceVersion: source.version,
  modified: false,
});

/** Taking the library's version of a reward. Whether it is on stays the group's. */
export const rewardUpdateFromLibrary = (source: LibraryReward): RewardUpdate => ({
  ...rewardContent(source),
  sourceVersion: source.version,
  modified: false,
});

/** A copy the library has a newer version of, with what that version would change. */
export interface LibraryUpdate<Item, Source> {
  readonly item: Item;
  readonly source: Source;
  readonly changes: readonly FieldChange[];
}

function pendingUpdates<
  Item extends ItemSource,
  Source extends { readonly id: string; readonly version: number },
>(
  items: readonly Item[],
  library: readonly Source[],
  diff: (item: Item, source: Source) => readonly FieldChange[],
): readonly LibraryUpdate<Item, Source>[] {
  const byId = new Map(library.map((source) => [source.id, source] as const));
  return items.flatMap((item) => {
    const source = item.sourceId === null ? undefined : byId.get(item.sourceId);
    if (source === undefined || source.version <= (item.sourceVersion ?? 0)) return [];
    const changes = diff(item, source);
    return changes.length === 0 ? [] : [{ item, source, changes }];
  });
}

/**
 * The group's tasks the library has a newer version of (spec 4). A newer version that changes
 * nothing the group would see is left out.
 */
export const pendingTaskUpdates = (
  items: readonly Task[],
  library: readonly LibraryTask[],
): readonly LibraryUpdate<Task, LibraryTask>[] =>
  pendingUpdates(items, library, (item, source) => diffLibraryItem(item, source));

/** The group's rewards the library has a newer version of. */
export const pendingRewardUpdates = (
  items: readonly Reward[],
  library: readonly LibraryReward[],
): readonly LibraryUpdate<Reward, LibraryReward>[] =>
  pendingUpdates(items, library, (item, source) => diffLibraryItem(item, source));

function restorableCopies<
  Item extends ItemSource,
  Source extends { readonly id: string; readonly version: number },
>(
  items: readonly Item[],
  library: readonly Source[],
  diff: (item: Item, source: Source) => readonly FieldChange[],
): readonly LibraryUpdate<Item, Source>[] {
  const byId = new Map(library.map((source) => [source.id, source] as const));
  return items.flatMap((item) => {
    if (item.origin !== 'library' || !item.modified) return [];
    const source = item.sourceId === null ? undefined : byId.get(item.sourceId);
    if (source === undefined || source.version > (item.sourceVersion ?? 0)) return [];
    return [{ item, source, changes: diff(item, source) }];
  });
}

/**
 * The library copies the group edited while the library has nothing newer (spec 4): "Obnovit z
 * knihovny" takes them back to the library's version, the way an update would. A copy the library
 * has a newer version of is an update instead, and one whose library item is gone can't go back.
 */
export const restorableTasks = (
  items: readonly Task[],
  library: readonly LibraryTask[],
): readonly LibraryUpdate<Task, LibraryTask>[] =>
  restorableCopies(items, library, (item, source) => diffLibraryItem(item, source));

/** The edited library copies among the group's rewards, as `restorableTasks`. */
export const restorableRewards = (
  items: readonly Reward[],
  library: readonly LibraryReward[],
): readonly LibraryUpdate<Reward, LibraryReward>[] =>
  restorableCopies(items, library, (item, source) => diffLibraryItem(item, source));

/**
 * Whether a group's item counts as edited in the group after this edit: it already did, or it came
 * from the library and the edit changes what the library manages. Switching it on or off does not.
 */
export function editMarksModified(item: Task, next: TaskContent): boolean;
export function editMarksModified(item: Reward, next: RewardContent): boolean;
export function editMarksModified(item: Task | Reward, next: TaskContent | RewardContent): boolean {
  if (item.modified) return true;
  if (item.sourceId === null) return false;
  const changes =
    'difficulty' in next
      ? diffTaskContent(item as Task, next)
      : diffRewardContent(item as Reward, next);
  return changes.length > 0;
}

/**
 * The library items a group already has: a copy keeps the library's id, and an item of the group's
 * own that was later taken into the library points at it by its source.
 */
export function ownedLibraryIds(
  items: readonly (ItemSource & { readonly id: string })[],
): ReadonlySet<string> {
  const owned = new Set<string>();
  for (const item of items) {
    owned.add(item.id);
    if (item.sourceId !== null) owned.add(item.sourceId);
  }
  return owned;
}

/** What is still to be copied into a group: everything planned it does not hold yet. */
export const missingItems = <T extends { readonly id: string }>(
  planned: readonly T[],
  existingIds: ReadonlySet<string>,
): readonly T[] => planned.filter((item) => !existingIds.has(item.id));
