import { describe, expect, it } from 'vitest';

import { Day, PlayerId } from '../../domain/ids';
import type { RoundResult } from '../../domain/roundResult';
import type { LocalizedText } from '../../domain/types';
import { translate, type TranslationKey, type TranslationParams } from '../../i18n/translate';

import { describeRoundResult, summarizeRoundResult } from './describeRoundResult';

const t = (key: TranslationKey, params?: TranslationParams): string => translate('cs', key, params);
const loc = (cs: string): LocalizedText => ({ cs, en: '', de: '' });

const result = (over: Partial<RoundResult> = {}): RoundResult => ({
  playerId: PlayerId('b'),
  day: Day(6),
  coinsBefore: 280,
  coinsAfterSettlement: 380,
  coinsAfter: 380,
  task: {
    outcome: 'completed',
    taskName: loc('P4 Duet'),
    partnerNames: ['Adam'],
    delta: 100,
    nominal: 100,
  },
  reservation: null,
  lapsedInvites: [],
  bids: [],
  targetedBy: [],
  ...over,
});

describe('describeRoundResult', () => {
  it('explains a lost task and an unpayable bid with the names and amounts', () => {
    const view = describeRoundResult(
      result({
        reservation: {
          outcome: 'lost',
          taskName: loc('H3 Kvíz'),
          partnerNames: [],
          winnerNames: ['Cyril'],
          winnerBalance: 170,
          balance: 380,
          rankReason: 'poorer',
        },
        bids: [
          {
            outcome: 'unaffordable',
            rewardName: loc('R3 Výběr hudby'),
            amount: 500,
            balance: 380,
            winnerName: 'Adam',
            winningAmount: 80,
          },
        ],
      }),
      t,
      'cs',
    );

    expect(view.task).toEqual({
      title: 'P4 Duet',
      delta: 100,
      verdict: { tone: 'success', label: 'Splněno' },
      notes: ['Ve dvojici s hráčem Adam'],
    });
    expect(view.reservation).toEqual({
      title: 'H3 Kvíz',
      delta: null,
      verdict: { tone: 'danger', label: 'Nevyšlo' },
      notes: ['Úkol připadl: Cyril.', 'Rozhodl menší zůstatek (170 mincí, tvůj 380 mincí).'],
    });
    expect(view.bids).toEqual([
      {
        title: 'R3 Výběr hudby',
        delta: null,
        verdict: { tone: 'danger', label: 'Nevyhráno' },
        notes: [
          'Přihoz 500 mincí byl vyšší než tvůj zůstatek (380 mincí).',
          'Odměna připadla hráči Adam za 80 mincí.',
        ],
      },
    ]);
    expect(view.punishments).toEqual([]);
  });

  it('says how much an outbid player was short, or that an equal bid came earlier', () => {
    const view = describeRoundResult(
      result({
        bids: [
          {
            outcome: 'outbid',
            rewardName: loc('R2'),
            amount: 80,
            winnerName: 'Bára',
            winningAmount: 100,
          },
          {
            outcome: 'outbid',
            rewardName: loc('R1'),
            amount: 40,
            winnerName: 'Adam',
            winningAmount: 40,
          },
        ],
      }),
      t,
      'cs',
    );
    expect(view.bids.map((bid) => bid.notes)).toEqual([
      ['Odměna připadla hráči Bára za 100 mincí, chybělo ti 20 mincí.'],
      ['Adam přihodil(a) stejně (40 mincí), ale dřív.'],
    ]);
  });

  it('tells a punishment winner where it landed and who lands on them', () => {
    const view = describeRoundResult(
      result({
        bids: [
          {
            outcome: 'won',
            rewardName: loc('R6 Nosič batohu'),
            description: loc('Ponese batoh.'),
            form: 'punish_someone',
            amount: 90,
            targetNames: ['Bára'],
            droppedTargetNames: ['Adam'],
          },
        ],
        targetedBy: [
          {
            form: 'punish_all',
            rewardName: loc('R5 Rozcvička'),
            description: loc(''),
            buyerName: 'Adam',
          },
        ],
      }),
      t,
      'cs',
    );
    expect(view.bids[0]).toEqual({
      title: 'R6 Nosič batohu',
      delta: -90,
      verdict: { tone: 'success', label: 'Vyhráno' },
      notes: [
        'Ponese batoh.',
        'Trest dostane: Bára.',
        'Terč Adam už byl obsazený jiným trestem, proto trest dostal někdo jiný.',
      ],
    });
    expect(view.punishments).toEqual([
      {
        title: 'R5 Rozcvička',
        delta: null,
        verdict: { tone: 'targeted', label: 'Trest pro všechny' },
        notes: ['Od hráče Adam.'],
      },
    ]);
  });

  it('explains a lapsed pair, a group short of players and a penalty the floor cut short', () => {
    const view = describeRoundResult(
      result({
        task: { outcome: 'no_task', taskName: null, partnerNames: [], delta: -20, nominal: -30 },
        reservation: { outcome: 'pairDeclined', taskName: loc('P1'), partnerNames: ['Cyril'] },
        lapsedInvites: [{ fromName: 'Adam', taskName: loc('P2 Zrcadlo') }],
      }),
      t,
      'cs',
    );
    expect(view.task).toEqual({
      title: 'Žádný úkol',
      delta: -20,
      verdict: { tone: 'danger', label: 'Pokuta bez úkolu' },
      notes: ['Pokuta byla 30 mincí, odečetlo se jen 20 mincí, protože zůstatek nejde pod nulu.'],
    });
    expect(view.reservation.notes).toEqual(['Dvojice propadla, Cyril pozvánku odmítl(a).']);
    expect(view.lapsedInvites).toEqual([
      'Pozvánka od hráče Adam na „P2 Zrcadlo“ propadla bez odpovědi.',
    ]);

    const group = describeRoundResult(
      result({
        reservation: { outcome: 'groupTooSmall', taskName: loc('G2'), count: 3, min: 4 },
      }),
      t,
      'cs',
    );
    expect(group.reservation.notes).toEqual([
      'Skupina se nesešla, přihlášených bylo 3 z potřebných 4.',
    ]);
  });
});

describe('summarizeRoundResult', () => {
  it('sums the round up in one line', () => {
    expect(
      summarizeRoundResult(
        result({
          reservation: { outcome: 'won', taskName: loc('H1'), partnerNames: [], rivals: 0 },
          bids: [
            {
              outcome: 'won',
              rewardName: loc('R3'),
              description: loc(''),
              form: 'reward',
              amount: 80,
              targetNames: [],
              droppedTargetNames: [],
            },
          ],
          targetedBy: [
            {
              form: 'punish_someone',
              rewardName: loc('R4'),
              description: loc(''),
              buyerName: 'Bára',
            },
          ],
        }),
        t,
      ),
    ).toBe('Splněno, rezervace vyšla, vyhrané odměny: 1, jsi terčem');
    expect(
      summarizeRoundResult(
        result({
          task: {
            outcome: 'failed',
            taskName: loc('S1'),
            partnerNames: [],
            delta: -50,
            nominal: -50,
          },
        }),
        t,
      ),
    ).toBe('Nesplněno');
  });
});
