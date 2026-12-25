import { describe, expect, it } from 'vitest';

import { PlayerId, PollId, TaskId } from '../../domain/ids';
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
    {
      myPlayer: null,
      currentDay: 3,
      hasReservation: false,
      currentRoundOpen: false,
      nextRoundOpen: false,
      noTaskReason: null,
      noReservationReason: null,
      pendingNames: [],
      pollsToVote: [],
      waitingProposals: [],
      decidedProposals: [],
      ...over,
    },
    t,
  ).map(({ key, title, action }) => ({ key, title, opens: action.opens }));

describe('reminderItems', () => {
  it('reminds a player of each running poll they have not voted in', () => {
    const list = reminderItems(
      {
        myPlayer: player(),
        currentDay: 3,
        hasReservation: true,
        currentRoundOpen: false,
        nextRoundOpen: false,
        noTaskReason: null,
        noReservationReason: null,
        pendingNames: [],
        waitingProposals: [],
        decidedProposals: [],
        pollsToVote: [
          { id: PollId('a'), title: 'Kam na výlet?', until: 'pá 11. 12. 18:00' },
          { id: PollId('b'), title: 'Večeře', until: null },
        ],
      },
      t,
    );
    expect(
      list.map(({ key, title, detail, action }) => ({ key, title, detail, opens: action.opens })),
    ).toEqual([
      {
        key: 'poll:a',
        title: 'Hlasuj v anketě: Kam na výlet?',
        detail: 'Hlasuje se do pá 11. 12. 18:00',
        opens: { poll: 'a' },
      },
      {
        key: 'poll:b',
        title: 'Hlasuj v anketě: Večeře',
        detail: 'Hlasuje se, dokud ji organizátor neukončí',
        opens: { poll: 'b' },
      },
    ]);
    expect(reminders({ pollsToVote: [{ id: PollId('a'), title: 'X', until: null }] })).toEqual([]);
  });

  it('reminds a player without a task or a reservation while that round has a category open', () => {
    expect(reminders({ myPlayer: player(), currentRoundOpen: true, nextRoundOpen: true })).toEqual([
      { key: 'noTask:3', title: 'Nemáš úkol na probíhající kolo', opens: 'currentRound' },
      { key: 'noReservation:4', title: 'Nemáš rezervaci na příští kolo', opens: 'nextRound' },
    ]);
  });

  it('says why when a pair ended, and keys the reminder by that reason', () => {
    const list = reminderItems(
      {
        myPlayer: player(),
        currentDay: 3,
        hasReservation: false,
        currentRoundOpen: true,
        nextRoundOpen: true,
        noTaskReason: { key: 'n:1', text: 'Bára opustila úkol.', noticeId: '1' },
        noReservationReason: { key: 'd:r', text: 'Cyril odmítl pozvánku.', noticeId: null },
        pendingNames: [],
        waitingProposals: [],
        decidedProposals: [],
        pollsToVote: [],
      },
      t,
    );
    expect(
      list.map(({ key, baseKey, detail, noticeId }) => ({ key, baseKey, detail, noticeId })),
    ).toEqual([
      { key: 'noTask:3:n:1', baseKey: 'noTask:3', detail: 'Bára opustila úkol.', noticeId: '1' },
      {
        key: 'noReservation:4:d:r',
        baseKey: 'noReservation:4',
        detail: 'Cyril odmítl pozvánku.',
        noticeId: null,
      },
    ]);
  });

  it('stays quiet with a task and a reservation, before a round opens, or without a character', () => {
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
    expect(
      reminders({
        myPlayer: busy,
        hasReservation: true,
        currentRoundOpen: true,
        nextRoundOpen: true,
      }),
    ).toEqual([]);
    expect(reminders({ myPlayer: busy })).toEqual([]);
    expect(reminders({ myPlayer: player() })).toEqual([]);
    expect(
      reminders({
        myPlayer: player({ status: 'pending' }),
        currentRoundOpen: true,
        nextRoundOpen: true,
      }),
    ).toEqual([]);
    expect(reminders({ currentRoundOpen: true, nextRoundOpen: true })).toEqual([]);
  });

  it('shows an admin the characters waiting for approval', () => {
    expect(reminders({ pendingNames: ['Omyl', 'Eva'] })).toEqual([
      { key: 'approvals:Omyl,Eva', title: 'Čekají na schválení: Omyl, Eva', opens: 'players' },
    ]);
  });

  it('tells a player how their proposals were decided, and leads to the list', () => {
    expect(
      reminderItems(
        {
          myPlayer: player(),
          currentDay: 3,
          hasReservation: true,
          currentRoundOpen: false,
          nextRoundOpen: false,
          noTaskReason: null,
          noReservationReason: null,
          pendingNames: [],
          pollsToVote: [],
          waitingProposals: [],
          decidedProposals: [
            { id: 'n1', approved: true, itemKind: 'task', name: 'Zpěv', reason: '', coins: 0 },
            { id: 'n2', approved: true, itemKind: 'reward', name: 'Dřepy', reason: '', coins: 30 },
            {
              id: 'n3',
              approved: false,
              itemKind: 'task',
              name: 'Běh',
              reason: 'Už je.',
              coins: 0,
            },
          ],
        },
        t,
      ).map(({ key, title, detail, action }) => ({ key, title, detail, opens: action.opens })),
    ).toEqual([
      {
        key: 'proposal:n1',
        title: 'Návrh schválen: Zpěv',
        detail: 'Organizátor ho přidal do hry.',
        opens: { list: 'tasks' },
      },
      {
        key: 'proposal:n2',
        title: 'Návrh schválen: Dřepy',
        detail: 'Organizátor ho přidal do hry. Mince za návrh: 30.',
        opens: { list: 'rewards' },
      },
      {
        key: 'proposal:n3',
        title: 'Návrh zamítnut: Běh',
        detail: 'Důvod: Už je.',
        opens: { list: 'tasks' },
      },
    ]);
  });

  it('reminds an organizer of the proposals waiting, keyed by which ones', () => {
    expect(
      reminders({
        waitingProposals: [
          { id: 'p1_0', kind: 'reward' },
          { id: 'p2_0', kind: 'task' },
        ],
      }),
    ).toEqual([
      { key: 'proposals:p1_0,p2_0', title: 'Návrhy čekají: 2', opens: { list: 'tasks' } },
    ]);
    expect(reminders({ waitingProposals: [{ id: 'p1_0', kind: 'reward' }] })).toEqual([
      { key: 'proposals:p1_0', title: 'Návrhy čekají: 1', opens: { list: 'rewards' } },
    ]);
  });
});
