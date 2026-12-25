import type { PlayerId } from '../../../domain/ids';
import type { RankReason, RoundReservationResult, RoundResult } from '../../../domain/roundResult';
import { localize } from '../../../i18n/localize';
import { formatCoins } from '../../../i18n/plurals';
import type { Locale, TranslationKey, TranslationParams } from '../../../i18n/translate';
import { csCollator } from '../../../lib/collator';

type Translate = (key: TranslationKey, params?: TranslationParams) => string;

/** One player in the reservation step of the evaluation. */
export interface ReservationRow {
  readonly playerId: PlayerId;
  readonly name: string;
  /** The final balance, after the settlement and the auction: the one the poorer rule ranks on. */
  readonly balance: number;
  /** The reserved task and whether the player gets it; null when they reserved nothing. */
  readonly reservation: { readonly won: boolean; readonly taskName: string } | null;
  readonly notes: readonly string[];
}

/**
 * Every player's reservation for the next round as the admin checks it before finishing (spec 6),
 * in the order the poorer rule weighs them: the smallest final balance first, then by name. A lost
 * reservation says who got the task and why, the same facts the player's round results give, told
 * about the player rather than to them.
 */
export function reservationRows(
  results: readonly RoundResult[],
  names: ReadonlyMap<PlayerId, string>,
  t: Translate,
  locale: Locale,
): readonly ReservationRow[] {
  return results
    .map((result) => ({
      playerId: result.playerId,
      name: names.get(result.playerId) ?? result.playerId,
      balance: result.coinsAfter,
      ...describeReservation(result.reservation, t, locale),
    }))
    .sort((a, b) => a.balance - b.balance || csCollator.compare(a.name, b.name));
}

function describeReservation(
  reservation: RoundReservationResult | null,
  t: Translate,
  locale: Locale,
): Pick<ReservationRow, 'reservation' | 'notes'> {
  if (reservation === null) return { reservation: null, notes: [] };
  const taskName = localize(reservation.taskName, locale);
  const lost = (notes: readonly string[]) => ({ reservation: { won: false, taskName }, notes });
  switch (reservation.outcome) {
    case 'won':
      return { reservation: { won: true, taskName }, notes: partnerNotes(reservation, t) };
    case 'lost':
      return lost([
        ...partnerNotes(reservation, t),
        t('results.lostTo', { names: reservation.winnerNames.join(', ') }),
        rankNote(reservation.rankReason, t, formatCoins(locale, reservation.winnerBalance)),
      ]);
    case 'pairUnanswered':
      return lost([t('results.pairUnanswered', { names: reservation.partnerNames.join(', ') })]);
    case 'pairDeclined':
      return lost([t('results.pairDeclined', { names: reservation.partnerNames.join(', ') })]);
    case 'taskGone':
      return lost([...partnerNotes(reservation, t), t('results.taskGone')]);
    case 'partnerGone':
      return lost([t('results.partnerGone')]);
    case 'groupTooSmall':
      return lost([t('results.groupTooSmall', { count: reservation.count, min: reservation.min })]);
    case 'groupFull':
      return lost([t('results.groupFull', { max: reservation.max }), seatNote(reservation, t)]);
  }
}

function partnerNotes(
  { partnerNames }: { partnerNames: readonly string[] },
  t: Translate,
): string[] {
  if (partnerNames.length === 0) return [];
  return partnerNames.length === 1
    ? [t('players.partnerWith', { name: partnerNames.join(', ') })]
    : [t('players.groupWith', { names: partnerNames.join(', ') })];
}

function rankNote(reason: RankReason, t: Translate, winnerBalance: string): string {
  switch (reason) {
    case 'poorer':
      return t('eval.rankPoorer', { balance: winnerBalance });
    case 'earlier':
      return t('results.rankEarlier');
    case 'order':
      return t('results.rankOrder');
  }
}

function seatNote({ rankReason }: { rankReason: RankReason }, t: Translate): string {
  switch (rankReason) {
    case 'poorer':
      return t('eval.groupFullPoorer');
    case 'earlier':
      return t('results.groupFullEarlier');
    case 'order':
      return t('results.groupFullOrder');
  }
}
