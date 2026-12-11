import { useMemo } from 'react';

import { useTranslation } from '../../i18n/LocaleProvider';
import { localize } from '../../i18n/localize';
import { categoryLabel } from '../../lib/category';
import { Select } from '../../ui/Select';
import { TextInput } from '../../ui/TextInput';

import {
  type LibraryFilter,
  type LibraryKind,
  libraryKeyLabel,
  type LibraryListItem,
  libraryTags,
  SYNTHETIC_KEYS,
} from './libraryItems';

const DIFFICULTIES = ['1', '2', '3', '4', '5', '6'];

/**
 * Search and filters over a library list (spec 4): words to find, then one select with the task
 * types or reward forms and every tag, and for tasks the difficulty. Shared by the owner's library
 * and the picker's one-by-one list.
 */
export function LibraryFilters({
  kind,
  items,
  filter,
  onChange,
}: {
  kind: LibraryKind;
  items: readonly LibraryListItem[];
  filter: LibraryFilter;
  onChange: (filter: LibraryFilter) => void;
}) {
  const { t, locale } = useTranslation();
  const tags = useMemo(() => libraryTags(items, locale), [items, locale]);
  const noTags = useMemo(() => new Map(), []);

  return (
    <div className="flex flex-col gap-2">
      <TextInput
        aria-label={t('library.search')}
        placeholder={t('library.search')}
        value={filter.query}
        onChange={(event) => onChange({ ...filter, query: event.target.value })}
        type="search"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Select
          aria-label={t('library.categoryFilter')}
          value={filter.key}
          onChange={(event) => onChange({ ...filter, key: event.target.value })}
        >
          <option value="">
            {t(kind === 'tasks' ? 'tasks.allCategories' : 'rewards.filterAll')}
          </option>
          {SYNTHETIC_KEYS[kind].map((key) => (
            <option key={key} value={key}>
              {libraryKeyLabel(key, noTags, t, locale)}
            </option>
          ))}
          {tags.map((tag) => (
            <option key={tag.cs} value={tag.cs}>
              {categoryLabel(localize(tag, locale))}
            </option>
          ))}
        </Select>
        {kind === 'tasks' && (
          <Select
            aria-label={t('tasks.difficultyLabel')}
            value={filter.difficulty}
            onChange={(event) => onChange({ ...filter, difficulty: event.target.value })}
          >
            <option value="">{t('library.anyDifficulty')}</option>
            {DIFFICULTIES.map((value) => (
              <option key={value} value={value}>
                {t('library.difficulty', { value })}
              </option>
            ))}
          </Select>
        )}
      </div>
    </div>
  );
}
