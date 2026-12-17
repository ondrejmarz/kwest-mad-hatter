import { describe, expect, it } from 'vitest';

import { RewardId, TaskId } from '../ids';
import type { LibraryReward, LibraryTask } from '../library';
import {
  libraryCategories,
  type LibraryEntry,
  libraryRewardEntry,
  libraryTaskEntry,
  rewardFormKey,
  selectLibraryItems,
} from '../librarySelection';

import { loc } from './fixtures';

const entries: readonly LibraryEntry[] = [
  { id: 's1', keys: ['Pohyb', '@type:solo'] },
  { id: 's2', keys: ['Pohyb', 'Venku', '@type:solo'] },
  { id: 'h1', keys: ['Hlava', '@type:solo'] },
  { id: 'p1', keys: ['Pohyb', '@type:pair'] },
];

describe('library entries', () => {
  it('put a task in its tags and its type', () => {
    const task: LibraryTask = {
      id: TaskId('p1'),
      name: loc('Duet'),
      description: loc(''),
      categories: [loc('Zpěv', 'Singing')],
      difficulty: 1,
      minPlayers: 2,
      maxPlayers: 2,
      coinReward: 100,
      manualCoins: false,
      active: true,
      version: 1,
    };
    expect(libraryTaskEntry(task)).toEqual({ id: 'p1', keys: ['Zpěv', '@type:pair'] });
  });

  it('put a reward in its tags and its form', () => {
    const reward: LibraryReward = {
      id: RewardId('r1'),
      name: loc('Úklid'),
      description: loc(''),
      categories: [loc('Chatka')],
      price: 100,
      form: 'punish_someone',
      minTargets: 1,
      maxTargets: 1,
      exclusivePerDay: true,
      active: true,
      version: 1,
    };
    expect(libraryRewardEntry(reward)).toEqual({
      id: 'r1',
      keys: ['Chatka', rewardFormKey('punish_someone')],
    });
    expect(rewardFormKey('punish_all')).toBe('@form:punish_all');
  });
});

describe('selectLibraryItems', () => {
  const none = new Set<string>();

  it('picks everything on offer, in the library order, and drops it all again', () => {
    expect(selectLibraryItems(entries, none, [], { kind: 'all' })).toEqual([
      's1',
      's2',
      'h1',
      'p1',
    ]);
    expect(selectLibraryItems(entries, none, ['s1', 'h1'], { kind: 'none' })).toEqual([]);
  });

  it('never picks what the group already has', () => {
    const owned = new Set(['s2']);
    expect(selectLibraryItems(entries, owned, [], { kind: 'all' })).toEqual(['s1', 'h1', 'p1']);
    expect(
      selectLibraryItems(entries, owned, ['s2'], { kind: 'item', id: 's2', on: true }),
    ).toEqual([]);
  });

  it('adds and drops a whole category, types included', () => {
    const moving = selectLibraryItems(entries, none, [], {
      kind: 'category',
      key: 'Pohyb',
      on: true,
    });
    expect(moving).toEqual(['s1', 's2', 'p1']);
    expect(
      selectLibraryItems(entries, none, moving, { kind: 'category', key: '@type:pair', on: false }),
    ).toEqual(['s1', 's2']);
  });

  it('combines: categories first, then one by one', () => {
    const picked = selectLibraryItems(entries, none, ['s1', 's2', 'p1'], {
      kind: 'item',
      id: 's2',
      on: false,
    });
    expect(picked).toEqual(['s1', 'p1']);
    expect(selectLibraryItems(entries, none, picked, { kind: 'item', id: 'h1', on: true })).toEqual(
      ['s1', 'h1', 'p1'],
    );
  });

  it('forgets ids that left the library', () => {
    expect(
      selectLibraryItems(entries, none, ['gone', 'h1'], { kind: 'item', id: 'x', on: true }),
    ).toEqual(['h1']);
  });
});

describe('libraryCategories', () => {
  it('counts every key once per item, what is still on offer and what is picked', () => {
    const doubled: readonly LibraryEntry[] = [...entries, { id: 'x', keys: ['Hlava', 'Hlava'] }];
    expect(libraryCategories(doubled, new Set(['s1']), ['s2', 'h1'])).toEqual([
      { key: 'Pohyb', total: 3, selectable: 2, selected: 1 },
      { key: '@type:solo', total: 3, selectable: 2, selected: 2 },
      { key: 'Venku', total: 1, selectable: 1, selected: 1 },
      { key: 'Hlava', total: 2, selectable: 2, selected: 1 },
      { key: '@type:pair', total: 1, selectable: 1, selected: 0 },
    ]);
  });
});
