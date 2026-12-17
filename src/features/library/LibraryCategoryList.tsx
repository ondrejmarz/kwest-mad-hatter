import { useMemo } from 'react';

import { type LibraryCategory, libraryCategories } from '../../domain/librarySelection';
import { useTranslation } from '../../i18n/LocaleProvider';
import { csCollator } from '../../lib/collator';

import { LibraryCheckRow } from './LibraryCheckRow';
import {
  type LibraryKind,
  libraryKeyLabel,
  type LibraryListItem,
  libraryTags,
  SYNTHETIC_KEYS,
} from './libraryItems';

const LIST = 'divide-y divide-border rounded-card border border-border bg-surface-raised';

/** Types or forms first, in their fixed order, then the tags by their label. */
export function LibraryCategoryList({
  kind,
  items,
  owned,
  selected,
  onToggle,
}: {
  kind: LibraryKind;
  items: readonly LibraryListItem[];
  owned: ReadonlySet<string>;
  selected: readonly string[];
  onToggle: (key: string, on: boolean) => void;
}) {
  const { t, locale } = useTranslation();
  const tags = useMemo(
    () => new Map(libraryTags(items, locale).map((tag) => [tag.cs, tag] as const)),
    [items, locale],
  );
  const categories = useMemo(() => {
    const synthetic = SYNTHETIC_KEYS[kind];
    const label = (category: LibraryCategory): string =>
      libraryKeyLabel(category.key, tags, t, locale);
    return [...libraryCategories(items, owned, selected)].sort((a, b) => {
      const rankA = synthetic.indexOf(a.key);
      const rankB = synthetic.indexOf(b.key);
      if (rankA !== -1 || rankB !== -1) {
        return (
          (rankA === -1 ? synthetic.length : rankA) - (rankB === -1 ? synthetic.length : rankB)
        );
      }
      return csCollator.compare(label(a), label(b));
    });
  }, [kind, items, owned, selected, tags, t, locale]);

  return (
    <div className={LIST}>
      {categories.map((category) => {
        const full = category.selectable > 0 && category.selected === category.selectable;
        return (
          <LibraryCheckRow
            key={category.key}
            checked={full}
            indeterminate={category.selected > 0 && !full}
            disabled={category.selectable === 0}
            onChange={() => onToggle(category.key, !full)}
            label={libraryKeyLabel(category.key, tags, t, locale)}
            trailing={
              <span className="text-sm tabular-nums text-content-muted">{category.total}</span>
            }
          />
        );
      })}
    </div>
  );
}
