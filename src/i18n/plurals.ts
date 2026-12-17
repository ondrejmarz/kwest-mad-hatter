import type { Locale } from './translate';

/**
 * The grammatical case a count of coins stands in. Czech tells them apart only in the singular:
 * "1 mince" (nominative) but "přidat 1 minci" (accusative).
 */
export type CoinCase = 'nominative' | 'accusative';

/** Correct coin plural per locale (spec 15.9): cs 1/2-4/5+, en/de 1/other. */
export function coinWord(
  locale: Locale,
  amount: number,
  grammaticalCase: CoinCase = 'nominative',
): string {
  const n = Math.abs(amount);
  switch (locale) {
    case 'cs':
      if (n === 1) {
        return grammaticalCase === 'accusative' ? 'minci' : 'mince';
      }
      if (n >= 2 && n <= 4) {
        return 'mince';
      }
      return 'mincí';
    case 'en':
      return n === 1 ? 'coin' : 'coins';
    case 'de':
      return n === 1 ? 'Münze' : 'Münzen';
  }
}

export function formatCoins(
  locale: Locale,
  amount: number,
  grammaticalCase: CoinCase = 'nominative',
): string {
  return `${amount} ${coinWord(locale, amount, grammaticalCase)}`;
}

/**
 * A number of players as the ones something is given to or taken from: cs "12 hráčům", de
 * "12 Spielern" (dative), en plainly "12 players".
 */
export function formatPlayersDative(locale: Locale, count: number): string {
  switch (locale) {
    case 'cs':
      return `${count} ${count === 1 ? 'hráči' : 'hráčům'}`;
    case 'en':
      return `${count} ${count === 1 ? 'player' : 'players'}`;
    case 'de':
      return `${count} ${count === 1 ? 'Spieler' : 'Spielern'}`;
  }
}

const ITEM_WORDS: Record<Locale, Record<'tasks' | 'rewards', readonly [string, string, string]>> = {
  // one, a few (cs 2 to 4), many
  cs: { tasks: ['úkol', 'úkoly', 'úkolů'], rewards: ['odměna', 'odměny', 'odměn'] },
  en: { tasks: ['task', 'tasks', 'tasks'], rewards: ['reward', 'rewards', 'rewards'] },
  de: {
    tasks: ['Aufgabe', 'Aufgaben', 'Aufgaben'],
    rewards: ['Belohnung', 'Belohnungen', 'Belohnungen'],
  },
};

/** A number of tasks or rewards with the right plural: cs "1 úkol", "3 úkoly", "84 úkolů". */
export function formatItems(locale: Locale, count: number, kind: 'tasks' | 'rewards'): string {
  const [one, few, many] = ITEM_WORDS[locale][kind];
  const n = Math.abs(count);
  const word = n === 1 ? one : locale === 'cs' && n >= 2 && n <= 4 ? few : many;
  return `${count} ${word}`;
}
