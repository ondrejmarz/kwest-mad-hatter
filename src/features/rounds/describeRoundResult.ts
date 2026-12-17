import type {
  RankReason,
  RoundBidResult,
  RoundReservationResult,
  RoundResult,
  RoundTargetedBy,
  RoundTaskResult,
} from '../../domain/roundResult';
import { localize } from '../../i18n/localize';
import { formatCoins } from '../../i18n/plurals';
import type { Locale, TranslationKey, TranslationParams } from '../../i18n/translate';

type Translate = (key: TranslationKey, params?: TranslationParams) => string;

/**
 * How a verdict reads: it worked out, it didn't, or a punishment lands on the player (a status in
 * the alarm colour, not a failure of theirs).
 */
export type VerdictTone = 'success' | 'danger' | 'targeted';

/** One line of the round results: what it is about, the coins it moved, the verdict and why. */
export interface OutcomeItem {
  readonly title: string;
  /** The coins it moved, shown signed; null when it moved none. */
  readonly delta: number | null;
  readonly verdict: { readonly tone: VerdictTone; readonly label: string } | null;
  readonly notes: readonly string[];
}

export interface RoundResultView {
  readonly task: OutcomeItem;
  readonly reservation: OutcomeItem;
  readonly lapsedInvites: readonly string[];
  readonly bids: readonly OutcomeItem[];
  readonly punishments: readonly OutcomeItem[];
}

interface Context {
  readonly t: Translate;
  readonly locale: Locale;
  readonly coins: (amount: number) => string;
}

/**
 * The round results in words (spec 6): each part of the stored account becomes a line with its
 * verdict and a plain explanation, so the dialog only lays them out. Everything comes from the
 * result itself; nothing is looked up elsewhere.
 */
export function describeRoundResult(
  result: RoundResult,
  t: Translate,
  locale: Locale,
): RoundResultView {
  const context: Context = { t, locale, coins: (amount) => formatCoins(locale, amount) };
  return {
    task: describeTask(result.task, context),
    reservation: describeReservation(result.reservation, context),
    lapsedInvites: result.lapsedInvites.map((invite) =>
      t('results.lapsedInvite', {
        name: invite.fromName,
        task: localize(invite.taskName, locale),
      }),
    ),
    bids: result.bids.map((bid) => describeBid(bid, context)),
    punishments: result.targetedBy.map((punishment) => describePunishment(punishment, context)),
  };
}

/** The round in one line, for a card that opens the full results. */
export function summarizeRoundResult(result: RoundResult, t: Translate): string {
  const parts = [
    result.task.outcome === 'completed'
      ? t('results.completed')
      : result.task.outcome === 'failed'
        ? t('results.failed')
        : t('results.summaryNoTask'),
  ];
  if (result.reservation !== null) {
    parts.push(
      result.reservation.outcome === 'won'
        ? t('results.summaryReservationWon')
        : t('results.summaryReservationLost'),
    );
  }
  const won = result.bids.filter((bid) => bid.outcome === 'won').length;
  if (won > 0) parts.push(t('results.summaryBidsWon', { count: won }));
  else if (result.bids.length > 0) parts.push(t('results.summaryBidsLost'));
  if (result.targetedBy.length > 0) parts.push(t('results.summaryTargeted'));
  return parts.join(', ');
}

function partnerNotes(names: readonly string[], { t }: Context): string[] {
  if (names.length === 0) return [];
  return names.length === 1
    ? [t('players.partnerWith', { name: names.join(', ') })]
    : [t('players.groupWith', { names: names.join(', ') })];
}

function describeTask(task: RoundTaskResult, context: Context): OutcomeItem {
  const { t, locale, coins } = context;
  const delta = task.delta !== 0 ? task.delta : null;
  // A penalty the balance floor cut short says so, or the numbers would not add up.
  const floored =
    task.nominal < 0 && task.delta !== task.nominal
      ? [t('results.floored', { penalty: coins(-task.nominal), applied: coins(-task.delta) })]
      : [];
  if (task.taskName === null) {
    return {
      title: t('results.noTask'),
      delta,
      verdict: delta !== null ? { tone: 'danger', label: t('results.noTaskPenalty') } : null,
      notes: floored,
    };
  }
  return {
    title: localize(task.taskName, locale),
    delta,
    verdict:
      task.outcome === 'completed'
        ? { tone: 'success', label: t('results.completed') }
        : { tone: 'danger', label: t('results.failed') },
    notes: [...partnerNotes(task.partnerNames, context), ...floored],
  };
}

function describeReservation(
  reservation: RoundReservationResult | null,
  context: Context,
): OutcomeItem {
  const { t, locale, coins } = context;
  if (reservation === null) {
    return { title: t('results.noReservation'), delta: null, verdict: null, notes: [] };
  }
  const lost = (notes: readonly string[]): OutcomeItem => ({
    title: localize(reservation.taskName, locale),
    delta: null,
    verdict: { tone: 'danger', label: t('results.lost') },
    notes,
  });
  switch (reservation.outcome) {
    case 'won':
      return {
        title: localize(reservation.taskName, locale),
        delta: null,
        verdict: { tone: 'success', label: t('results.won') },
        notes: [
          ...partnerNotes(reservation.partnerNames, context),
          ...(reservation.rivals > 0 ? [t('results.rivals', { count: reservation.rivals })] : []),
        ],
      };
    case 'lost':
      return lost([
        ...partnerNotes(reservation.partnerNames, context),
        t('results.lostTo', { names: reservation.winnerNames.join(', ') }),
        rankNote(reservation.rankReason, context, {
          winner: coins(reservation.winnerBalance),
          mine: coins(reservation.balance),
        }),
      ]);
    case 'pairUnanswered':
      return lost([t('results.pairUnanswered', { names: reservation.partnerNames.join(', ') })]);
    case 'pairDeclined':
      return lost([t('results.pairDeclined', { names: reservation.partnerNames.join(', ') })]);
    case 'groupTooSmall':
      return lost([t('results.groupTooSmall', { count: reservation.count, min: reservation.min })]);
    case 'groupFull':
      return lost([
        t('results.groupFull', { max: reservation.max }),
        seatNote(reservation.rankReason, context, coins(reservation.balance)),
      ]);
  }
}

function rankNote(
  reason: RankReason,
  { t }: Context,
  balances: { readonly winner: string; readonly mine: string },
): string {
  switch (reason) {
    case 'poorer':
      return t('results.rankPoorer', balances);
    case 'earlier':
      return t('results.rankEarlier');
    case 'order':
      return t('results.rankOrder');
  }
}

function seatNote(reason: RankReason, { t }: Context, mine: string): string {
  switch (reason) {
    case 'poorer':
      return t('results.groupFullPoorer', { mine });
    case 'earlier':
      return t('results.groupFullEarlier');
    case 'order':
      return t('results.groupFullOrder');
  }
}

function describeBid(bid: RoundBidResult, context: Context): OutcomeItem {
  const { t, locale, coins } = context;
  const title = localize(bid.rewardName, locale);
  const notWon = { tone: 'danger', label: t('results.bidLost') } as const;
  const winnerNote = (name: string | null, amount: number | null): string =>
    name !== null && amount !== null
      ? t('results.winnerIs', { name, amount: coins(amount) })
      : t('results.noWinner');
  switch (bid.outcome) {
    case 'won': {
      const description = localize(bid.description, locale);
      return {
        title,
        delta: -bid.amount,
        verdict: { tone: 'success', label: t('results.bidWon') },
        notes: [
          ...(description !== '' ? [description] : []),
          ...(bid.form === 'punish_all' ? [t('results.targetsAll')] : []),
          ...(bid.targetNames.length > 0
            ? [t('results.targets', { names: bid.targetNames.join(', ') })]
            : []),
          ...(bid.droppedTargetNames.length > 0
            ? [t('results.droppedTargets', { names: bid.droppedTargetNames.join(', ') })]
            : []),
        ],
      };
    }
    case 'outbid':
      return {
        title,
        delta: null,
        verdict: notWon,
        notes: [
          bid.winningAmount === bid.amount
            ? t('results.outbidTie', { name: bid.winnerName, amount: coins(bid.amount) })
            : t('results.outbid', {
                name: bid.winnerName,
                amount: coins(bid.winningAmount),
                missing: coins(bid.winningAmount - bid.amount),
              }),
        ],
      };
    case 'unaffordable':
      return {
        title,
        delta: null,
        verdict: notWon,
        notes: [
          t('results.unaffordable', { amount: coins(bid.amount), balance: coins(bid.balance) }),
          winnerNote(bid.winnerName, bid.winningAmount),
        ],
      };
    case 'limit':
      return {
        title,
        delta: null,
        verdict: notWon,
        notes: [
          t('results.limit', { limit: bid.limit }),
          winnerNote(bid.winnerName, bid.winningAmount),
        ],
      };
  }
}

function describePunishment(punishment: RoundTargetedBy, { t, locale }: Context): OutcomeItem {
  const description = localize(punishment.description, locale);
  return {
    title: localize(punishment.rewardName, locale),
    delta: null,
    verdict: {
      tone: 'targeted',
      label: punishment.form === 'punish_all' ? t('results.targetedAll') : t('results.targeted'),
    },
    notes: [
      t('results.targetedBy', { name: punishment.buyerName }),
      ...(description !== '' ? [description] : []),
    ],
  };
}
