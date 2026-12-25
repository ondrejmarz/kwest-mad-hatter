import { describe, expect, it } from 'vitest';

import { PlayerId, RewardId, TaskId } from '../ids';
import {
  copyGroupReward,
  copyGroupTask,
  copyLibraryReward,
  copyLibraryTask,
  diffLibraryItem,
  editMarksModified,
  type LibraryReward,
  type LibraryTask,
  libraryCoins,
  missingItems,
  nextLibraryVersion,
  ownedLibraryIds,
  pendingRewardUpdates,
  pendingTaskUpdates,
  restorableRewards,
  restorableTasks,
  rewardUpdateFromLibrary,
  taskUpdateFromLibrary,
} from '../library';

import { loc, makeReward, makeTask } from './fixtures';

const libraryTask = (over: Partial<LibraryTask> = {}): LibraryTask => ({
  id: TaskId('task-1'),
  name: loc('Dřepy'),
  description: loc('Udělej 20 dřepů.'),
  categories: [loc('Pohyb')],
  difficulty: 2,
  minPlayers: 1,
  maxPlayers: 1,
  coinReward: 120,
  manualCoins: false,
  active: true,
  version: 1,
  ...over,
});

const libraryReward = (over: Partial<LibraryReward> = {}): LibraryReward => ({
  id: RewardId('reward-1'),
  name: loc('Dezert navíc'),
  description: loc('Dostaneš dezert.'),
  categories: [],
  price: 40,
  form: 'reward',
  minTargets: 0,
  maxTargets: 0,
  exclusivePerDay: true,
  active: true,
  version: 1,
  ...over,
});

describe('nextLibraryVersion', () => {
  it('starts a new item at 1 and adds one on every edit', () => {
    expect(nextLibraryVersion(null)).toBe(1);
    expect(nextLibraryVersion(3)).toBe(4);
  });
});

describe('copies from the library', () => {
  it('pays the formula unless the coins were set by hand', () => {
    expect(libraryCoins(libraryTask({ difficulty: 3, coinReward: 999 }))).toBe(140);
    expect(libraryCoins(libraryTask({ manualCoins: true, coinReward: 999 }))).toBe(999);
  });

  it('copies a task under its library id, fresh for the group and tied to its source', () => {
    const source = libraryTask({ version: 4, active: true, coinReward: 1 });
    expect(copyLibraryTask(source)).toEqual({
      id: 'task-1',
      name: source.name,
      description: source.description,
      categories: source.categories,
      difficulty: 2,
      minPlayers: 1,
      maxPlayers: 1,
      coinReward: 120,
      manualCoins: false,
      usedByPlayerIds: [],
      active: true,
      origin: 'library',
      sourceId: 'task-1',
      sourceVersion: 4,
      modified: false,
      proposedBy: null,
    });
  });

  it('copies a reward under its library id', () => {
    const source = libraryReward({ form: 'punish_someone', minTargets: 1, maxTargets: 2 });
    expect(copyLibraryReward(source)).toEqual({
      id: 'reward-1',
      name: source.name,
      description: source.description,
      categories: [],
      price: 40,
      form: 'punish_someone',
      minTargets: 1,
      maxTargets: 2,
      exclusivePerDay: true,
      active: true,
      origin: 'library',
      sourceId: 'reward-1',
      sourceVersion: 1,
      modified: false,
      proposedBy: null,
    });
  });

  it("takes another group's task over without who has done it or proposed it", () => {
    const proposedBy = { playerId: PlayerId('p2'), playerName: 'Bára' };
    const task = {
      ...makeTask({ usedByPlayerIds: [PlayerId('p1')], modified: true, proposedBy }),
      x: 1,
    };
    expect(copyGroupTask(task)).toEqual({ ...task, usedByPlayerIds: [], proposedBy: null });
    const reward = makeReward({ proposedBy });
    expect(copyGroupReward(reward)).toEqual({ ...reward, proposedBy: null });
  });
});

describe('diffLibraryItem', () => {
  const copyOf = (source: LibraryTask) => makeTask(copyLibraryTask(source));

  it('finds nothing between a copy and the version it was taken from', () => {
    const source = libraryTask({ categories: [loc('Pohyb'), loc('Venku')] });
    expect(diffLibraryItem(copyOf(source), source)).toEqual([]);
    const reward = libraryReward();
    expect(diffLibraryItem(makeReward(copyLibraryReward(reward)), reward)).toEqual([]);
  });

  it("lists a task's changed fields in order, its coins as the copy would get them", () => {
    const copy = copyOf(libraryTask());
    const source = libraryTask({
      name: loc('Dřepy', 'Squats', 'Kniebeugen'),
      description: loc('Udělej 30 dřepů.'),
      categories: [loc('Pohyb'), loc('Venku')],
      difficulty: 4,
      minPlayers: 2,
      maxPlayers: 2,
      version: 2,
    });
    expect(diffLibraryItem(copy, source)).toEqual([
      { field: 'name', before: copy.name, after: source.name },
      { field: 'description', before: copy.description, after: source.description },
      { field: 'categories', before: copy.categories, after: source.categories },
      { field: 'difficulty', before: 2, after: 4 },
      { field: 'coins', before: 120, after: 160 },
      { field: 'size', before: { min: 1, max: 1 }, after: { min: 2, max: 2 } },
    ]);
  });

  it('notices a category renamed in place and coins set by hand', () => {
    const copy = copyOf(libraryTask());
    expect(
      diffLibraryItem(copy, libraryTask({ categories: [loc('Pohyb', 'Moving')] })).map(
        (change) => change.field,
      ),
    ).toEqual(['categories']);
    expect(
      diffLibraryItem(copy, libraryTask({ manualCoins: true, coinReward: 300 })).map(
        (change) => change.field,
      ),
    ).toEqual(['coins']);
    expect(
      diffLibraryItem(copy, libraryTask({ maxPlayers: 3, minPlayers: 1 })).map(
        (change) => change.field,
      ),
    ).toEqual(['size']);
  });

  it("lists a reward's changed fields in order", () => {
    const copy = makeReward(copyLibraryReward(libraryReward()));
    const source = libraryReward({
      price: 60,
      form: 'punish_someone',
      minTargets: 1,
      maxTargets: 1,
    });
    expect(diffLibraryItem(copy, source)).toEqual([
      { field: 'price', before: 40, after: 60 },
      { field: 'form', before: 'reward', after: 'punish_someone' },
      { field: 'targets', before: { min: 0, max: 0 }, after: { min: 1, max: 1 } },
    ]);
    expect(diffLibraryItem(copy, libraryReward({ maxTargets: 0, categories: [loc('X')] }))).toEqual(
      [{ field: 'categories', before: [], after: [loc('X')] }],
    );
  });
});

describe('updates from the library', () => {
  it("writes the library's content, version and coins, and clears the group's edits", () => {
    const source = libraryTask({ version: 3, difficulty: 5 });
    expect(taskUpdateFromLibrary(source)).toEqual({
      name: source.name,
      description: source.description,
      categories: source.categories,
      difficulty: 5,
      minPlayers: 1,
      maxPlayers: 1,
      coinReward: 180,
      manualCoins: false,
      sourceVersion: 3,
      modified: false,
    });
    const reward = libraryReward({ version: 2, price: 99 });
    expect(rewardUpdateFromLibrary(reward)).toEqual({
      name: reward.name,
      description: reward.description,
      categories: [],
      price: 99,
      form: 'reward',
      minTargets: 0,
      maxTargets: 0,
      sourceVersion: 2,
      modified: false,
    });
  });

  it('offers only copies the library has a newer, visibly different version of', () => {
    const old = libraryTask({ id: TaskId('a'), version: 1 });
    const copyA = makeTask(copyLibraryTask(old));
    const copyB = makeTask(copyLibraryTask(libraryTask({ id: TaskId('b'), version: 2 })));
    const copyC = makeTask(copyLibraryTask(libraryTask({ id: TaskId('c'), version: 1 })));
    const own = makeTask({ id: TaskId('own') });
    const unversioned = makeTask({ id: TaskId('d'), sourceId: 'd', sourceVersion: null });
    const library = [
      libraryTask({ id: TaskId('a'), version: 2, difficulty: 6 }),
      // Newer, but nothing the group would see changed (only switched off in the library).
      libraryTask({ id: TaskId('b'), version: 3, active: false }),
      // Same version: nothing to offer.
      libraryTask({ id: TaskId('c'), version: 1, difficulty: 6 }),
      libraryTask({ id: TaskId('d'), version: 1 }),
    ];
    const updates = pendingTaskUpdates([copyA, copyB, copyC, own, unversioned], library);
    expect(updates.map((update) => update.item.id)).toEqual(['a', 'd']);
    expect(updates[0]?.changes.map((change) => change.field)).toEqual(['difficulty', 'coins']);
    // A copy whose source left the library is offered nothing.
    expect(pendingTaskUpdates([copyA], [])).toEqual([]);
  });

  it('offers rewards the same way', () => {
    const copy = makeReward(copyLibraryReward(libraryReward()));
    const updates = pendingRewardUpdates([copy], [libraryReward({ version: 2, price: 10 })]);
    expect(updates).toEqual([
      {
        item: copy,
        source: libraryReward({ version: 2, price: 10 }),
        changes: [{ field: 'price', before: 40, after: 10 }],
      },
    ]);
  });
});

describe('restorableTasks', () => {
  it('offers the edited copies the library has nothing newer of', () => {
    const source = libraryTask({ id: TaskId('a'), version: 2 });
    const edited = makeTask({ ...copyLibraryTask(source), difficulty: 5, modified: true });
    const untouched = makeTask(copyLibraryTask(libraryTask({ id: TaskId('b'), version: 1 })));
    const behind = makeTask({
      ...copyLibraryTask(libraryTask({ id: TaskId('c'), version: 1 })),
      modified: true,
    });
    const own = makeTask({ id: TaskId('own'), modified: true });
    const library = [
      source,
      libraryTask({ id: TaskId('b') }),
      libraryTask({ id: TaskId('c'), version: 2 }),
    ];
    const restorable = restorableTasks([edited, untouched, behind, own], library);
    // The copy behind the library is an update, not a restore.
    expect(restorable.map((row) => row.item.id)).toEqual(['a']);
    expect(restorable[0]?.changes.map((change) => change.field)).toEqual(['difficulty']);
    // Its library item gone, nothing brings it back.
    expect(restorableTasks([edited], [])).toEqual([]);
  });

  it('offers rewards the same way', () => {
    const source = libraryReward();
    const edited = makeReward({ ...copyLibraryReward(source), price: 99, modified: true });
    expect(restorableRewards([edited], [source])).toEqual([
      { item: edited, source, changes: [{ field: 'price', before: 99, after: 40 }] },
    ]);
  });
});

describe('editMarksModified', () => {
  const copy = makeTask(copyLibraryTask(libraryTask()));

  it('marks a library copy whose content the group changed', () => {
    expect(editMarksModified(copy, { ...copy, difficulty: 3 })).toBe(true);
    expect(editMarksModified(copy, { ...copy })).toBe(false);
  });

  it('keeps a copy that was already edited marked', () => {
    expect(editMarksModified({ ...copy, modified: true }, { ...copy })).toBe(true);
  });

  it("never marks the group's own items", () => {
    expect(editMarksModified(makeTask(), { ...makeTask(), difficulty: 6 })).toBe(false);
  });

  it('marks rewards the same way', () => {
    const reward = makeReward(copyLibraryReward(libraryReward()));
    expect(editMarksModified(reward, { ...reward, price: 1 })).toBe(true);
    expect(editMarksModified(reward, { ...reward })).toBe(false);
  });
});

describe('ownedLibraryIds and missingItems', () => {
  it('counts both a copy and an own item later taken into the library', () => {
    const items = [
      makeTask({ id: TaskId('task-1'), sourceId: 'task-1' }),
      makeTask({ id: TaskId('auto9'), sourceId: 'task-7' }),
      makeTask({ id: TaskId('own') }),
    ];
    expect([...ownedLibraryIds(items)].sort()).toEqual(['auto9', 'own', 'task-1', 'task-7']);
  });

  it('leaves out what the group already holds', () => {
    const planned = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(missingItems(planned, new Set(['b']))).toEqual([{ id: 'a' }, { id: 'c' }]);
  });
});
