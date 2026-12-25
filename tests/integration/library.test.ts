import { readFileSync } from 'node:fs';

import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import {
  collection,
  doc,
  type Firestore,
  getDoc,
  getDocs,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { deleteUnfinishedGroup, fillGroup, finishGroup } from '../../src/data/groupSetup';
import { addFromLibrary, applyLibraryUpdates } from '../../src/data/libraryCopy';
import { applyLibraryTaskImport } from '../../src/data/libraryImport';
import { parseLibraryReward, parseLibraryTask } from '../../src/data/schemas/catalog';
import { parseTurnus } from '../../src/data/schemas/turnus';
import { createGroup } from '../../src/data/transactions/createGroup';
import { saveLibraryTask } from '../../src/data/transactions/saveLibraryItem';
import {
  DEFAULT_GROUP_SETTINGS,
  type GroupDraft,
  type GroupSetup,
  groupSettingsOf,
} from '../../src/domain/group';
import type { LibraryReward, LibraryTask } from '../../src/domain/library';

/**
 * The library and the groups' copies (spec 4) against the emulator with the rules on: the owner
 * keeps the library and founds groups from it or from another group, an organizer adds from it and
 * takes its updates. Reads for assertions bypass the rules.
 */
const T = 'demo';
const NEW = 'letni-tabor';
let env: RulesTestEnvironment;

const asDb = (uid: string): Firestore =>
  env.authenticatedContext(uid).firestore() as unknown as Firestore;

const read = async (docPath: string): Promise<Record<string, unknown> | undefined> => {
  let data: Record<string, unknown> | undefined;
  await env.withSecurityRulesDisabled(async (ctx) => {
    const snap = await getDoc(doc(ctx.firestore(), docPath));
    data = snap.data() as Record<string, unknown> | undefined;
  });
  return data;
};

const ids = async (colPath: string): Promise<string[]> => {
  let found: string[] = [];
  await env.withSecurityRulesDisabled(async (ctx) => {
    const snap = await getDocs(collection(ctx.firestore(), colPath));
    found = snap.docs.map((docSnap) => docSnap.id).sort();
  });
  return found;
};

const text = (cs: string) => ({ cs, en: '', de: '' });

const libraryTaskDoc = (overrides: Record<string, unknown> = {}) => ({
  name: text('Úklid'),
  description: text('Ukliď stan.'),
  categories: [text('Tábor')],
  difficulty: 2,
  minPlayers: 1,
  maxPlayers: 1,
  coinReward: 120,
  manualCoins: false,
  active: true,
  version: 1,
  updatedAt: Timestamp.now(),
  ...overrides,
});

const libraryRewardDoc = (overrides: Record<string, unknown> = {}) => ({
  name: text('Zmrzlina'),
  description: text(''),
  categories: [],
  price: 100,
  form: 'reward',
  minTargets: 0,
  maxTargets: 0,
  exclusivePerDay: true,
  active: true,
  version: 1,
  updatedAt: Timestamp.now(),
  ...overrides,
});

/** The library as the app reads it. */
const library = async (): Promise<{ tasks: LibraryTask[]; rewards: LibraryReward[] }> => {
  const tasks: LibraryTask[] = [];
  const rewards: LibraryReward[] = [];
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    for (const snap of (await getDocs(collection(db, 'catalogTasks'))).docs) {
      const task = parseLibraryTask(snap.id, snap.data());
      if (task) tasks.push(task);
    }
    for (const snap of (await getDocs(collection(db, 'catalogRewards'))).docs) {
      const reward = parseLibraryReward(snap.id, snap.data());
      if (reward) rewards.push(reward);
    }
  });
  return { tasks, rewards };
};

const draft = (overrides: Partial<GroupDraft> = {}): GroupDraft => ({
  name: 'Letní tábor',
  slug: NEW,
  playerCode: 'leto26',
  settings: DEFAULT_GROUP_SETTINGS,
  ...overrides,
});

const pick = (taskIds: string[], rewardIds: string[]): GroupSetup => ({
  copyFrom: null,
  taskIds,
  rewardIds,
});

beforeAll(async () => {
  vi.stubGlobal('navigator', { onLine: true });
  env = await initializeTestEnvironment({
    projectId: 'demo-tabor',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

afterAll(async () => {
  await env.cleanup();
  vi.unstubAllGlobals();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const put = (path: string, data: Record<string, unknown>): Promise<void> =>
      setDoc(doc(db, path), data);
    await put('owners/boss', {});
    await put('catalogTasks/lt1', libraryTaskDoc());
    await put('catalogTasks/lt2', libraryTaskDoc({ name: text('Hlídka'), difficulty: 4 }));
    await put('catalogTasks/lt3', libraryTaskDoc({ name: text('Pryč'), active: false }));
    await put(
      'catalogTasks/lt4',
      libraryTaskDoc({ name: text('Ručně'), coinReward: 300, manualCoins: true }),
    );
    await put('catalogRewards/lr1', libraryRewardDoc());
    // A running group with an organizer: one copy from the library, one item of its own.
    await put(`turnuses/${T}`, {
      name: 'Demo',
      slug: T,
      archived: false,
      currentDay: 1,
      dayLocked: false,
      memberEpoch: 0,
      startingCoins: 50,
      failPenalty: 20,
      noPickPenalty: 10,
      allowNegativeBalance: false,
      maxActiveRewardsPerPlayer: 2,
      maxActivePunishesPerPlayer: 1,
      publicProfiles: true,
      allowTaskSwitch: false,
      nextDayCategories: [],
      currentDayCategories: [],
    });
    await put(`turnuses/${T}/private/config`, { playerCode: 'PLAY01' });
    await put(`turnuses/${T}/members/admin`, { role: 'admin', epoch: 0 });
    await put(`turnuses/${T}/roles/admin`, { role: 'admin', epoch: 0 });
    const { version: _v, updatedAt: _u, ...content } = libraryTaskDoc();
    await put(`turnuses/${T}/tasks/lt1`, {
      ...content,
      usedByPlayerIds: ['p1'],
      origin: 'library',
      sourceId: 'lt1',
      sourceVersion: 1,
      modified: false,
    });
    await put(`turnuses/${T}/tasks/own`, {
      ...content,
      name: text('Vlastní'),
      active: false,
      usedByPlayerIds: [],
      origin: 'group',
      sourceId: null,
      sourceVersion: null,
      modified: false,
    });
    const { version: _rv, updatedAt: _ru, ...reward } = libraryRewardDoc();
    await put(`turnuses/${T}/rewards/lr1`, {
      ...reward,
      origin: 'library',
      sourceId: 'lr1',
      sourceVersion: 1,
      modified: true,
    });
  });
});

describe('the library', () => {
  it('starts an item at version 1 and moves it on with every save', async () => {
    const owner = asDb('boss');
    const { version: _v, updatedAt: _u, ...task } = libraryTaskDoc();
    const created = await saveLibraryTask(owner, null, task);
    if (!created.ok) throw new Error('not saved');
    expect(await read(`catalogTasks/${created.value}`)).toMatchObject({ version: 1 });
    expect((await saveLibraryTask(owner, created.value, { ...task, difficulty: 5 })).ok).toBe(true);
    expect(await read(`catalogTasks/${created.value}`)).toMatchObject({
      version: 2,
      difficulty: 5,
    });
    // An organizer keeps no library.
    expect((await saveLibraryTask(asDb('admin'), null, task)).ok).toBe(false);
  });

  it('imports a table, moving on only the items it changes', async () => {
    const owner = asDb('boss');
    const rows = [
      {
        name: text('Úklid'),
        description: text('Ukliď stan.'),
        categories: [text('Tábor')],
        difficulty: 2,
        minPlayers: 1,
        maxPlayers: 1,
      },
      {
        name: text('Hlídka'),
        description: text('Noční hlídka.'),
        categories: [text('Tábor')],
        difficulty: 4,
        minPlayers: 1,
        maxPlayers: 1,
      },
      {
        name: text('Nový'),
        description: text(''),
        categories: [],
        difficulty: 1,
        minPlayers: 2,
        maxPlayers: 2,
      },
    ];
    expect(await applyLibraryTaskImport(owner, rows)).toEqual({
      created: 1,
      updated: 1,
      unchanged: 1,
    });
    expect((await read('catalogTasks/lt1'))?.version).toBe(1);
    expect(await read('catalogTasks/lt2')).toMatchObject({
      version: 2,
      description: text('Noční hlídka.'),
    });
    expect(await applyLibraryTaskImport(owner, rows)).toEqual({
      created: 0,
      updated: 0,
      unchanged: 3,
    });
  });
});

describe('founding a group', () => {
  it('copies the picked library items, then finishes', async () => {
    const owner = asDb('boss');
    const created = await createGroup(owner, draft(), pick(['lt1', 'lt4'], ['lr1']));
    expect(created.ok).toBe(true);
    expect(await fillGroup(owner, NEW)).toEqual({
      ok: true,
      value: { tasks: 2, rewards: 1, lost: 0 },
    });
    expect(await ids(`turnuses/${NEW}/tasks`)).toEqual(['lt1', 'lt4']);
    expect(await read(`turnuses/${NEW}/tasks/lt1`)).toMatchObject({
      origin: 'library',
      sourceId: 'lt1',
      sourceVersion: 1,
      modified: false,
      coinReward: 120,
      usedByPlayerIds: [],
      active: true,
    });
    // Coins set by hand in the library come along; the rest follow the formula.
    expect((await read(`turnuses/${NEW}/tasks/lt4`))?.coinReward).toBe(300);
    expect(await read(`turnuses/${NEW}/rewards/lr1`)).toMatchObject({
      origin: 'library',
      sourceVersion: 1,
    });
    const finished = await finishGroup(owner, 'boss', NEW);
    expect(finished.ok).toBe(true);
    expect((await read(`turnuses/${NEW}`))?.setup).toBeNull();
    // Founded, its items are its organizers' now.
    expect((await fillGroup(owner, NEW)).ok).toBe(true);
    expect((await addFromLibrary(owner, NEW, (await library()).tasks, [])).ok).toBe(false);
  });

  it('picks up a founding cut off halfway, copying only what is missing', async () => {
    const owner = asDb('boss');
    await createGroup(owner, draft(), pick(['lt1', 'lt2'], ['lr1']));
    const { tasks } = await library();
    expect(
      (
        await addFromLibrary(
          owner,
          NEW,
          tasks.filter((task) => task.id === 'lt1'),
          [],
        )
      ).ok,
    ).toBe(true);
    expect(await fillGroup(owner, NEW)).toEqual({
      ok: true,
      value: { tasks: 1, rewards: 1, lost: 0 },
    });
    expect(await ids(`turnuses/${NEW}/tasks`)).toEqual(['lt1', 'lt2']);
  });

  it('counts picks the library no longer has instead of finishing quietly empty', async () => {
    const owner = asDb('boss');
    // Picked while the wizard was open, then the library was imported anew under new ids.
    await createGroup(owner, draft(), pick(['lt1', 'gone-task'], ['gone-reward']));
    expect(await fillGroup(owner, NEW)).toEqual({
      ok: true,
      value: { tasks: 1, rewards: 0, lost: 2 },
    });
    expect(await ids(`turnuses/${NEW}/tasks`)).toEqual(['lt1']);
  });

  it('copies another group: its settings, every item, their tie to the library', async () => {
    const owner = asDb('boss');
    // The wizard takes the settings from the group it copies.
    const source = parseTurnus(T, (await read(`turnuses/${T}`)) ?? {});
    if (source === null) throw new Error('no source group');
    await createGroup(owner, draft({ settings: groupSettingsOf(source) }), {
      copyFrom: T,
      taskIds: [],
      rewardIds: [],
    });
    expect(await fillGroup(owner, NEW)).toEqual({
      ok: true,
      value: { tasks: 2, rewards: 1, lost: 0 },
    });
    expect(await read(`turnuses/${NEW}`)).toMatchObject({
      startingCoins: 50,
      publicProfiles: true,
    });
    expect(await read(`turnuses/${NEW}/tasks/lt1`)).toMatchObject({
      sourceId: 'lt1',
      sourceVersion: 1,
      usedByPlayerIds: [],
    });
    expect(await read(`turnuses/${NEW}/tasks/own`)).toMatchObject({
      origin: 'group',
      active: false,
    });
    expect((await read(`turnuses/${NEW}/rewards/lr1`))?.modified).toBe(true);
  });

  it('throws an unfinished group away, and only that', async () => {
    const owner = asDb('boss');
    await createGroup(owner, draft(), pick(['lt1'], []));
    await fillGroup(owner, NEW);
    expect((await deleteUnfinishedGroup(owner, NEW)).ok).toBe(true);
    expect(await read(`turnuses/${NEW}`)).toBeUndefined();
    expect(await ids(`turnuses/${NEW}/tasks`)).toEqual([]);
    expect((await deleteUnfinishedGroup(owner, T)).ok).toBe(false);
    expect(await read(`turnuses/${T}`)).toBeDefined();
  });
});

describe('a group and the library', () => {
  it('lets an organizer add library items as copies', async () => {
    const { tasks } = await library();
    const result = await addFromLibrary(
      asDb('admin'),
      T,
      tasks.filter((task) => task.id === 'lt2'),
      [],
    );
    expect(result.ok).toBe(true);
    expect(await read(`turnuses/${T}/tasks/lt2`)).toMatchObject({
      origin: 'library',
      sourceVersion: 1,
      difficulty: 4,
    });
  });

  it('takes an update: the new content and version, the group keeps who did it', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(
        doc(ctx.firestore(), 'catalogTasks/lt1'),
        libraryTaskDoc({ difficulty: 3, coinReward: 140, version: 2 }),
      );
      await setDoc(
        doc(ctx.firestore(), 'catalogRewards/lr1'),
        libraryRewardDoc({ price: 150, version: 3 }),
      );
    });
    const { tasks, rewards } = await library();
    const task = tasks.find((candidate) => candidate.id === 'lt1');
    const reward = rewards.find((candidate) => candidate.id === 'lr1');
    if (task === undefined || reward === undefined) throw new Error('no source');
    const result = await applyLibraryUpdates(
      asDb('admin'),
      T,
      [{ itemId: 'lt1', source: task }],
      [{ itemId: 'lr1', source: reward }],
    );
    expect(result.ok).toBe(true);
    expect(await read(`turnuses/${T}/tasks/lt1`)).toMatchObject({
      difficulty: 3,
      coinReward: 140,
      sourceVersion: 2,
      modified: false,
      usedByPlayerIds: ['p1'],
    });
    expect(await read(`turnuses/${T}/rewards/lr1`)).toMatchObject({
      price: 150,
      sourceVersion: 3,
      modified: false,
    });
    // A player takes nothing from the library.
    expect(
      (await applyLibraryUpdates(asDb('alice'), T, [{ itemId: 'lt1', source: task }], [])).ok,
    ).toBe(false);
  });
});
