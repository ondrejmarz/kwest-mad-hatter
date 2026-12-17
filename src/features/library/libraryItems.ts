import { type LibraryReward, type LibraryTask, libraryCoins } from '../../domain/library';
import {
  type LibraryEntry,
  libraryRewardEntry,
  libraryTaskEntry,
  rewardFormKey,
} from '../../domain/librarySelection';
import type { LocalizedText, RewardForm } from '../../domain/types';
import { localize } from '../../i18n/localize';
import type { Locale, TranslationKey } from '../../i18n/translate';
import { categoryLabel } from '../../lib/category';
import { csCollator } from '../../lib/collator';
import { TYPE_OPTIONS } from '../../lib/group';
import { matchesQuery } from '../../lib/search';

const REWARD_FORMS: readonly RewardForm[] = ['reward', 'punish_someone', 'punish_all'];

/** Tasks or rewards: the library and every list of it come in these two kinds. */
export type LibraryKind = 'tasks' | 'rewards';

/**
 * A library task or reward as its lists show it (spec 4): what to search, filter and pick it by.
 * Built from either kind, so one list, one filter and one picker serve both.
 */
export interface LibraryListItem extends LibraryEntry {
  readonly name: LocalizedText;
  readonly description: LocalizedText;
  readonly categories: readonly LocalizedText[];
  /** A task's difficulty; `null` for a reward. */
  readonly difficulty: number | null;
  /** A reward's form; `null` for a task. */
  readonly form: RewardForm | null;
  /** What a copy pays (a task) or costs (a reward). */
  readonly coins: number;
  readonly active: boolean;
}

export const taskListItem = (task: LibraryTask): LibraryListItem => ({
  ...libraryTaskEntry(task),
  name: task.name,
  description: task.description,
  categories: task.categories,
  difficulty: task.difficulty,
  form: null,
  coins: libraryCoins(task),
  active: task.active,
});

export const rewardListItem = (reward: LibraryReward): LibraryListItem => ({
  ...libraryRewardEntry(reward),
  name: reward.name,
  description: reward.description,
  categories: reward.categories,
  difficulty: null,
  form: reward.form,
  coins: reward.price,
  active: reward.active,
});

/** Active ones first, each part by name in the reader's language. */
export function sortLibraryItems(
  items: readonly LibraryListItem[],
  locale: Locale,
): readonly LibraryListItem[] {
  return [...items].sort(
    (a, b) =>
      Number(!a.active) - Number(!b.active) ||
      csCollator.compare(localize(a.name, locale), localize(b.name, locale)),
  );
}

/** What a library list is narrowed to: words to find, one category key, a difficulty. */
export interface LibraryFilter {
  readonly query: string;
  /** '' for every category, else a tag's `cs`, a task type key or a reward form key. */
  readonly key: string;
  /** '' for every difficulty, else one of 1 to 6 as typed in the select. */
  readonly difficulty: string;
}

export const NO_FILTER: LibraryFilter = { query: '', key: '', difficulty: '' };

/** Whether an item passes the filter; the query looks at the name and description in any language. */
export function matchesLibraryFilter(item: LibraryListItem, filter: LibraryFilter): boolean {
  if (filter.key !== '' && !item.keys.includes(filter.key)) return false;
  if (filter.difficulty !== '' && String(item.difficulty) !== filter.difficulty) return false;
  const texts = [item.name, item.description].flatMap((text) => [text.cs, text.en, text.de]);
  return matchesQuery(texts, filter.query);
}

/** Every real tag among the items, by its `cs` identity, sorted by its label. */
export function libraryTags(
  items: readonly LibraryListItem[],
  locale: Locale,
): readonly LocalizedText[] {
  const byCs = new Map<string, LocalizedText>();
  for (const item of items) {
    for (const tag of item.categories) if (!byCs.has(tag.cs)) byCs.set(tag.cs, tag);
  }
  return [...byCs.values()].sort((a, b) =>
    csCollator.compare(localize(a, locale), localize(b, locale)),
  );
}

/** The synthetic keys a kind of item belongs to besides its tags, in the order lists show them. */
export const SYNTHETIC_KEYS: Record<LibraryKind, readonly string[]> = {
  tasks: TYPE_OPTIONS.map((option) => option.key),
  rewards: REWARD_FORMS.map(rewardFormKey),
};

/**
 * How a category key reads: a task type or a reward form by its name, a tag by its label in the
 * reader's language, without its emoji.
 */
export function libraryKeyLabel(
  key: string,
  tags: ReadonlyMap<string, LocalizedText>,
  t: (key: TranslationKey) => string,
  locale: Locale,
): string {
  const type = TYPE_OPTIONS.find((option) => option.key === key);
  if (type !== undefined) return t(`tasks.${type.labelKey}`);
  const form = REWARD_FORMS.find((candidate) => rewardFormKey(candidate) === key);
  if (form !== undefined) return t(`rewards.forms.${form}`);
  return categoryLabel(localize(tags.get(key) ?? { cs: key, en: '', de: '' }, locale));
}
