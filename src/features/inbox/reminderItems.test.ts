import { describe, expect, it } from 'vitest';

import { PlayerId, TaskId } from '../../domain/ids';
import type { Player } from '../../domain/types';
import { translate, type TranslationKey, type TranslationParams } from '../../i18n/translate';

import { reminderItems, type ReminderSources } from './reminderItems';

const t = (key: TranslationKey, params?: TranslationParams): string => translate('cs', key, params);

const player = (over: Partial<Player> = {}): Player => ({
  id: PlayerId('adam'),
  name: 'Adam',
  coins: 100,
  status: 'approved',
  ownerUids: [],
  needsPick: true,
  activeTask: null,
  ...over,
});

const reminders = (over: Partial<ReminderSources>) =>
  reminderItems(
    { myPlayer: null, hasReservation: false, nextRoundOpen: false, pendingNames: [], ...over },
    t,
  ).map(({ key, title, action }) => ({ key, title, to: action.to }));

describe('reminderItems', () => {
  it('reminds a player without a task, and without a reservation while the next round is open', () => {
    expect(reminders({ myPlayer: player(), nextRoundOpen: true })).toEqual([
      { key: 'noTask', title: 'Nemáš úkol na probíhající kolo', to: '/tasks' },
      { key: 'noReservation', title: 'Nemáš rezervaci na příští kolo', to: '/tasks' },
    ]);
  });

  it('stays quiet with a task and a reservation, before the next round opens, or without a character', () => {
    const busy = player({
      activeTask: {
        taskId: TaskId('s1'),
        name: { cs: 'S1', en: '', de: '' },
        description: { cs: '', en: '', de: '' },
        difficulty: 1,
        coinReward: 100,
        partnerIds: [],
        partnerNames: [],
      },
    });
    expect(reminders({ myPlayer: busy, hasReservation: true, nextRoundOpen: true })).toEqual([]);
    expect(reminders({ myPlayer: busy })).toEqual([]);
    expect(reminders({ myPlayer: player({ status: 'pending' }), nextRoundOpen: true })).toEqual([]);
    expect(reminders({ nextRoundOpen: true })).toEqual([]);
  });

  it('shows an admin the characters waiting for approval', () => {
    expect(reminders({ pendingNames: ['Omyl', 'Eva'] })).toEqual([
      { key: 'approvals', title: 'Čekají na schválení: Omyl, Eva', to: '/players' },
    ]);
  });
});
