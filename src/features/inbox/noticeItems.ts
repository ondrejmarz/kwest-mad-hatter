import type { LedgerEntryDoc } from '../../data/schemas/ledger';
import type { NoticeDoc } from '../../data/schemas/notice';
import type { RoundResultDoc } from '../../data/schemas/roundResult';
import { localize } from '../../i18n/localize';
import type { Locale, TranslationKey, TranslationParams } from '../../i18n/translate';
import { summarizeRoundResult } from '../rounds';
import type { TaskListFocus } from '../tasks';

type Translate = (key: TranslationKey, params?: TranslationParams) => string;

/** One notice in the inbox: what happened, a line about it, the coins it moved, and where it leads. */
export interface NoticeItem {
  /** The read-state key, stable while the notice lives. */
  readonly key: string;
  /** When it happened, for the order; null when unknown, which keeps it on top. */
  readonly at: number | null;
  readonly title: string;
  readonly detail: string;
  readonly delta: number | null;
  /** What tapping it opens: the round results, the task list for one round, or nothing. */
  readonly opens: 'results' | TaskListFocus | null;
  /**
   * It happened in a round already evaluated, so it shows only until read: from then on the round's
   * results stand for that round.
   */
  readonly past: boolean;
}

export interface NoticeSources {
  readonly currentDay: number;
  /** Notices about pairs the other side ended, as stored in the player's inbox. */
  readonly pairNotices: readonly NoticeDoc[];
  /** The player's coin history; the organizer's adjustments become notices. */
  readonly ledger: readonly LedgerEntryDoc[];
  /** The categories open for the next round, as their keys. */
  readonly nextRoundCategories: readonly string[];
  readonly categoryLabel: (key: string) => string;
  /** How many of the current round's bids aim a punishment at the player. */
  readonly targetCount: number;
  readonly roundResult: RoundResultDoc | null;
}

/**
 * The notices in the player's inbox (spec 7), newest first: the pair notices the other side's commit
 * left, the organizer's coin adjustments, the categories opened for the next round, the bids aiming
 * a punishment at the player, and the last round's results. So everything is about the previous, the
 * current or the next round: notices from this round stay, those from the round before only until
 * read (`past`), and older ones drop out; the coin history keeps the adjustments.
 */
export function noticeItems(sources: NoticeSources, t: Translate, locale: Locale): NoticeItem[] {
  const since = sources.currentDay - 1;
  const items: NoticeItem[] = [];

  if (sources.nextRoundCategories.length > 0) {
    items.push({
      key: `k:${sources.currentDay + 1}:${[...sources.nextRoundCategories].sort().join(',')}`,
      at: null,
      title: t('inbox.categoriesOpened'),
      detail: sources.nextRoundCategories.map(sources.categoryLabel).join(', '),
      delta: null,
      opens: 'nextRound',
      past: false,
    });
  }
  if (sources.targetCount > 0) {
    items.push({
      key: `p:${sources.currentDay}:${sources.targetCount}`,
      at: null,
      title: t('inbox.targeted'),
      detail: t('inbox.targetedText', { count: sources.targetCount }),
      delta: null,
      opens: null,
      past: false,
    });
  }
  for (const notice of sources.pairNotices) {
    if (notice.day < since) continue;
    const params = { name: notice.fromName, task: localize(notice.taskName, locale) };
    items.push({
      key: `n:${notice.id}`,
      at: notice.createdAt,
      title: t(`inbox.${notice.kind}`),
      detail: t(`inbox.${notice.kind}Text`, params),
      delta: null,
      opens: notice.kind === 'partnerLeft' ? 'currentRound' : null,
      past: notice.day < sources.currentDay,
    });
  }
  for (const entry of sources.ledger) {
    if (entry.kind !== 'adjust' || entry.day < since) continue;
    items.push({
      key: `c:${entry.id}`,
      at: entry.createdAt,
      title: t('inbox.coinsAdjusted'),
      detail: entry.note,
      delta: entry.delta,
      opens: null,
      past: entry.day < sources.currentDay,
    });
  }
  const result = sources.roundResult;
  if (result !== null) {
    items.push({
      key: `r:${result.day}`,
      at: result.createdAt,
      title: t('results.title', { day: result.day }),
      detail: summarizeRoundResult(result, t),
      delta: result.coinsAfter - result.coinsBefore,
      opens: 'results',
      past: false,
    });
  }
  // Newest first; a notice without a time of its own is about now.
  const when = (item: NoticeItem): number => item.at ?? Number.MAX_SAFE_INTEGER;
  return items.sort((a, b) => when(b) - when(a));
}
