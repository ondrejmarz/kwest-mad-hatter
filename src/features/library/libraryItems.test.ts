import { describe, expect, it } from 'vitest';

import { RewardId, TaskId } from '../../domain/ids';
import type { LibraryReward, LibraryTask } from '../../domain/library';

import {
  libraryKeyLabel,
  libraryTags,
  matchesLibraryFilter,
  NO_FILTER,
  rewardListItem,
  sortLibraryItems,
  taskListItem,
} from './libraryItems';

const loc = (cs: string, en = '', de = '') => ({ cs, en, de });

const task = (over: Partial<LibraryTask> = {}): LibraryTask => ({
  id: TaskId('t1'),
  name: loc('Dřepy', 'Squats'),
  description: loc('Udělej 20 dřepů.'),
  categories: [loc('💪 Pohyb', 'Movement')],
  difficulty: 2,
  minPlayers: 2,
  maxPlayers: 2,
  coinReward: 0,
  manualCoins: false,
  active: true,
  version: 1,
  ...over,
});

const reward = (over: Partial<LibraryReward> = {}): LibraryReward => ({
  id: RewardId('r1'),
  name: loc('Úklid'),
  description: loc(''),
  categories: [],
  price: 100,
  form: 'punish_someone',
  minTargets: 1,
  maxTargets: 1,
  exclusivePerDay: true,
  active: true,
  version: 1,
  ...over,
});

describe('library list items', () => {
  it('carry the keys, the coins a copy pays and what a reward costs', () => {
    expect(taskListItem(task())).toMatchObject({
      keys: ['💪 Pohyb', '@type:pair'],
      coins: 120,
      difficulty: 2,
      form: null,
    });
    expect(rewardListItem(reward())).toMatchObject({
      keys: ['@form:punish_someone'],
      coins: 100,
      difficulty: null,
      form: 'punish_someone',
    });
  });

  it('sort the active ones first, each by name', () => {
    const items = [
      taskListItem(task({ id: TaskId('a'), name: loc('Žába'), active: false })),
      taskListItem(task({ id: TaskId('b'), name: loc('Žirafa') })),
      taskListItem(task({ id: TaskId('c'), name: loc('Áčko') })),
    ];
    expect(sortLibraryItems(items, 'cs').map((item) => item.id)).toEqual(['c', 'b', 'a']);
  });

  it('filter by words in any language, a category key and a difficulty', () => {
    const item = taskListItem(task());
    expect(matchesLibraryFilter(item, NO_FILTER)).toBe(true);
    expect(matchesLibraryFilter(item, { ...NO_FILTER, query: 'squat' })).toBe(true);
    expect(matchesLibraryFilter(item, { ...NO_FILTER, query: 'drepu' })).toBe(true);
    expect(matchesLibraryFilter(item, { ...NO_FILTER, query: 'kliky' })).toBe(false);
    expect(matchesLibraryFilter(item, { ...NO_FILTER, key: '@type:pair' })).toBe(true);
    expect(matchesLibraryFilter(item, { ...NO_FILTER, key: '@type:solo' })).toBe(false);
    expect(matchesLibraryFilter(item, { ...NO_FILTER, difficulty: '2' })).toBe(true);
    expect(matchesLibraryFilter(item, { ...NO_FILTER, difficulty: '3' })).toBe(false);
  });

  it('name a key: a type or form by its label, a tag without its emoji', () => {
    const t = (key: string) => `[${key}]`;
    const tags = new Map(libraryTags([taskListItem(task())], 'en').map((tag) => [tag.cs, tag]));
    expect(libraryKeyLabel('@type:solo', tags, t, 'cs')).toBe('[tasks.typeSolo]');
    expect(libraryKeyLabel('@form:punish_all', tags, t, 'cs')).toBe('[rewards.forms.punish_all]');
    expect(libraryKeyLabel('💪 Pohyb', tags, t, 'en')).toBe('Movement');
    expect(libraryKeyLabel('Neznámá', tags, t, 'en')).toBe('Neznámá');
  });
});
