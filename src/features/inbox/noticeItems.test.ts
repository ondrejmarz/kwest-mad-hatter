import { describe, expect, it } from 'vitest';

import type { LedgerEntryDoc } from '../../data/schemas/ledger';
import type { NoticeDoc } from '../../data/schemas/notice';
import type { RoundResultDoc } from '../../data/schemas/roundResult';
import { Day, PlayerId, TaskId } from '../../domain/ids';
import { translate, type TranslationKey, type TranslationParams } from '../../i18n/translate';

import { noticeItems, type NoticeSources } from './noticeItems';

const t = (key: TranslationKey, params?: TranslationParams): string => translate('cs', key, params);
const loc = (cs: string) => ({ cs, en: '', de: '' });

const pairNotice = (over: Partial<NoticeDoc>): NoticeDoc => ({
  id: 'n1',
  kind: 'pairCancelled',
  round: 'next',
  fromPlayerId: PlayerId('adam'),
  fromName: 'Adam',
  taskId: TaskId('p1'),
  taskName: loc('P1 Tichá dohoda'),
  day: Day(4),
  createdAt: 400,
  ...over,
});

const adjust = (over: Partial<LedgerEntryDoc & { kind: 'adjust' }>): LedgerEntryDoc => ({
  id: 'c1',
  kind: 'adjust',
  note: 'Bonus za úklid',
  day: Day(4),
  delta: 40,
  seq: 0,
  createdAt: 300,
  ...over,
});

const result: RoundResultDoc = {
  playerId: PlayerId('bara'),
  day: Day(3),
  coinsBefore: 100,
  coinsAfterSettlement: 200,
  coinsAfter: 200,
  task: {
    outcome: 'completed',
    taskName: loc('S1'),
    partnerNames: [],
    delta: 100,
    nominal: 100,
  },
  reservation: null,
  lapsedInvites: [],
  bids: [],
  targetedBy: [],
  createdAt: 100,
};

const items = (over: Partial<NoticeSources> = {}) =>
  noticeItems(
    {
      currentDay: 4,
      pairNotices: [],
      ledger: [],
      nextRoundCategories: [],
      categoryLabel: (key) => key.toUpperCase(),
      targetCount: 0,
      roundResult: null,
      ...over,
    },
    t,
    'cs',
  );

describe('noticeItems', () => {
  it('puts the timeless notices on top, then the rest newest first', () => {
    const list = items({
      nextRoundCategories: ['pohyb', 'hlava'],
      targetCount: 2,
      pairNotices: [pairNotice({})],
      ledger: [
        adjust({}),
        {
          id: 'x',
          kind: 'task',
          taskName: loc('S1'),
          outcome: 'completed',
          day: Day(4),
          delta: 100,
          seq: 0,
          createdAt: 350,
        },
      ],
      roundResult: result,
    });
    expect(
      list.map(({ key, title, detail, delta, opens }) => ({ key, title, detail, delta, opens })),
    ).toEqual([
      {
        key: 'k:5:hlava,pohyb',
        title: 'Kategorie na příští kolo jsou otevřené',
        detail: 'POHYB, HLAVA',
        delta: null,
        opens: 'nextRound',
      },
      {
        key: 'p:4:2',
        title: 'Někdo si tě vybral jako terč',
        detail:
          'V dražbě na tebe míří přihozy: 2. Kdo to je, prozradí až vyhodnocení, a jen když vyhraje.',
        delta: null,
        opens: null,
      },
      {
        key: 'n:n1',
        title: 'Dvojice je zrušená',
        detail: 'Adam zrušil(a) dvojici na „P1 Tichá dohoda“.',
        delta: null,
        opens: null,
      },
      {
        key: 'c:c1',
        title: 'Organizátor ti upravil mince',
        detail: 'Bonus za úklid',
        delta: 40,
        opens: null,
      },
      { key: 'r:3', title: 'Výsledky kola 3', detail: 'Splněno', delta: 100, opens: 'results' },
    ]);
  });

  it('says who left a pair task or withdrew an invite, and leads to the tasks after a lost task', () => {
    const list = items({
      pairNotices: [
        pairNotice({ id: 'a', kind: 'partnerLeft', round: 'current', createdAt: 2 }),
        pairNotice({ id: 'b', kind: 'inviteWithdrawn', createdAt: 1 }),
      ],
    });
    expect(list.map(({ detail, opens }) => ({ detail, opens }))).toEqual([
      {
        detail: 'Adam opustil(a) „P1 Tichá dohoda“, takže ho nemáš ani ty. Vyber si jiný úkol.',
        opens: 'currentRound',
      },
      { detail: 'Adam zrušil(a) pozvánku na „P1 Tichá dohoda“.', opens: null },
    ]);
  });

  it('drops notices and adjustments older than the round before', () => {
    expect(
      items({ pairNotices: [pairNotice({ day: Day(2) })], ledger: [adjust({ day: Day(2) })] }),
    ).toEqual([]);
    expect(items({ ledger: [adjust({ day: Day(3) })] })).toHaveLength(1);
  });

  it('marks what happened in the round before as past, but never the standing notices', () => {
    const list = items({
      nextRoundCategories: ['pohyb'],
      targetCount: 1,
      pairNotices: [pairNotice({ id: 'old', day: Day(3) }), pairNotice({ id: 'new' })],
      ledger: [adjust({ id: 'old', day: Day(3) }), adjust({ id: 'new' })],
      roundResult: result,
    });
    expect(list.filter((item) => item.past).map((item) => item.key)).toEqual(['n:old', 'c:old']);
  });
});
