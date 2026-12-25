import { describe, expect, it } from 'vitest';

import { Day, PlayerId } from '../../../domain/ids';
import type { RoundReservationResult, RoundResult } from '../../../domain/roundResult';
import type { LocalizedText } from '../../../domain/types';
import { translate, type TranslationKey, type TranslationParams } from '../../../i18n/translate';

import { reservationRows } from './reservationRows';

const t = (key: TranslationKey, params?: TranslationParams): string => translate('cs', key, params);
const loc = (cs: string): LocalizedText => ({ cs, en: '', de: '' });

const result = (
  id: string,
  coinsAfter: number,
  reservation: RoundReservationResult | null,
): RoundResult => ({
  playerId: PlayerId(id),
  day: Day(6),
  coinsBefore: coinsAfter,
  coinsAfterSettlement: coinsAfter,
  coinsAfter,
  task: { outcome: 'no_task', taskName: null, partnerNames: [], delta: 0, nominal: 0 },
  reservation,
  lapsedInvites: [],
  bids: [],
  targetedBy: [],
});

const names = new Map(
  ['Adam', 'Bára', 'Cyril', 'David', 'Eva'].map((name) => [PlayerId(name), name] as const),
);
const rows = (results: readonly RoundResult[]) => reservationRows(results, names, t, 'cs');

describe('reservationRows', () => {
  it('lists everyone from the smallest final balance, and says who got a lost task and why', () => {
    const lost = (rankReason: 'poorer' | 'earlier' | 'order'): RoundReservationResult => ({
      outcome: 'lost',
      taskName: loc('H3 Kvíz'),
      partnerNames: [],
      winnerNames: ['Cyril'],
      winnerBalance: 170,
      balance: 380,
      rankReason,
    });
    expect(
      rows([
        result('Bára', 380, lost('poorer')),
        result('Adam', 380, null),
        result('Cyril', 170, {
          outcome: 'won',
          taskName: loc('H3 Kvíz'),
          partnerNames: [],
          rivals: 1,
        }),
        result('David', 380, lost('earlier')),
        result('Eva', 400, lost('order')),
      ]),
    ).toEqual([
      {
        playerId: 'Cyril',
        name: 'Cyril',
        balance: 170,
        reservation: { won: true, taskName: 'H3 Kvíz' },
        notes: [],
      },
      { playerId: 'Adam', name: 'Adam', balance: 380, reservation: null, notes: [] },
      {
        playerId: 'Bára',
        name: 'Bára',
        balance: 380,
        reservation: { won: false, taskName: 'H3 Kvíz' },
        notes: ['Úkol připadl: Cyril.', 'Rozhodl menší zůstatek (170 mincí).'],
      },
      {
        playerId: 'David',
        name: 'David',
        balance: 380,
        reservation: { won: false, taskName: 'H3 Kvíz' },
        notes: ['Úkol připadl: Cyril.', 'Zůstatky byly stejné, rozhodla dřívější rezervace.'],
      },
      {
        playerId: 'Eva',
        name: 'Eva',
        balance: 400,
        reservation: { won: false, taskName: 'H3 Kvíz' },
        notes: [
          'Úkol připadl: Cyril.',
          'Zůstatky i čas rezervace byly stejné, rozhodlo pevné pořadí.',
        ],
      },
    ]);
  });

  it('names the partners of a pair or group, and explains an expired pair or group', () => {
    const notes = rows([
      result('Adam', 100, {
        outcome: 'won',
        taskName: loc('P1 Tichá dohoda'),
        partnerNames: ['Bára'],
        rivals: 0,
      }),
      result('Bára', 110, {
        outcome: 'lost',
        taskName: loc('G1 Týmová stavba'),
        partnerNames: ['Cyril', 'David'],
        winnerNames: ['Eva'],
        winnerBalance: 90,
        balance: 110,
        rankReason: 'poorer',
      }),
      result('Cyril', 120, {
        outcome: 'pairUnanswered',
        taskName: loc('P2 Zrcadlo'),
        partnerNames: ['David'],
      }),
      result('David', 130, {
        outcome: 'pairDeclined',
        taskName: loc('P2 Zrcadlo'),
        partnerNames: ['Cyril'],
      }),
      result('Eva', 140, {
        outcome: 'groupTooSmall',
        taskName: loc('G2 Velká výprava'),
        count: 3,
        min: 4,
      }),
      result('Filip', 150, { outcome: 'taskGone', taskName: loc('S1'), partnerNames: [] }),
      result('Gabi', 160, { outcome: 'partnerGone', taskName: loc('P3') }),
    ]).map((row) => row.notes);
    expect(notes).toEqual([
      ['Ve dvojici s hráčem Bára'],
      [
        'Ve skupině s hráči Cyril, David',
        'Úkol připadl: Eva.',
        'Rozhodl menší zůstatek (90 mincí).',
      ],
      ['Dvojice propadla, David na pozvánku neodpověděl(a).'],
      ['Dvojice propadla, Cyril pozvánku odmítl(a).'],
      ['Skupina se nesešla, přihlášených bylo 3 z potřebných 4.'],
      ['Organizátor úkol mezitím smazal, rezervace propadla.'],
      ['Organizátor mezitím smazal postavu parťáka, dvojice propadla.'],
    ]);
  });

  it('explains a seat lost in a full group by each ranking reason', () => {
    const full = (id: string, rankReason: 'poorer' | 'earlier' | 'order') =>
      result(id, 200, {
        outcome: 'groupFull',
        taskName: loc('G1 Týmová stavba'),
        max: 4,
        balance: 200,
        rankReason,
      });
    expect(
      rows([full('Adam', 'poorer'), full('Bára', 'earlier'), full('Cyril', 'order')]).map(
        (row) => row.notes,
      ),
    ).toEqual([
      ['Skupina byla plná, míst bylo 4.', 'Místa dostali hráči s menším zůstatkem.'],
      [
        'Skupina byla plná, míst bylo 4.',
        'Při stejném zůstatku dostali místa ti s dřívější rezervací.',
      ],
      ['Skupina byla plná, míst bylo 4.', 'Při stejném zůstatku i čase rozhodlo pevné pořadí.'],
    ]);
  });
});
