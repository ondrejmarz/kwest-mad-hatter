import { type ReactNode, useMemo, useState } from 'react';

import { selectLibraryItems, type SelectionAction } from '../../domain/librarySelection';
import { useTranslation } from '../../i18n/LocaleProvider';
import { formatItems } from '../../i18n/plurals';
import { cx } from '../../lib/cx';
import { SectionLabel } from '../../ui/SectionLabel';

import { LibraryCategoryList } from './LibraryCategoryList';
import { LibraryFilters } from './LibraryFilters';
import { LibraryItemList } from './LibraryItemList';
import {
  type LibraryKind,
  type LibraryListItem,
  matchesLibraryFilter,
  NO_FILTER,
  sortLibraryItems,
} from './libraryItems';

type View = 'categories' | 'items';

/**
 * Picking tasks or rewards from the library (spec 4), for a new group and for a group that wants
 * more. "Vše" takes every active item in one tap (and a second tap drops them), "Podle kategorií"
 * ticks whole categories, types and forms included, "Po jednom" ticks single items in a list with
 * search and filters. All three work on the same choice, so categories can pick first and single
 * items fine-tune it. What the group already has is greyed out and can't be picked again. The
 * count picked stays in sight at the head.
 */
export function LibraryPicker({
  kind,
  items,
  owned,
  selected,
  onChange,
}: {
  kind: LibraryKind;
  items: readonly LibraryListItem[];
  owned: ReadonlySet<string>;
  selected: readonly string[];
  onChange: (selected: readonly string[]) => void;
}) {
  const { t, locale } = useTranslation();
  const [view, setView] = useState<View>('categories');
  const [filter, setFilter] = useState(NO_FILTER);

  // Only what is switched on in the library is on offer.
  const offered = useMemo(
    () =>
      sortLibraryItems(
        items.filter((item) => item.active),
        locale,
      ),
    [items, locale],
  );
  const selectable = offered.filter((item) => !owned.has(item.id)).length;
  const allSelected = selectable > 0 && selected.length === selectable;
  const act = (action: SelectionAction): void =>
    onChange(selectLibraryItems(offered, owned, selected, action));

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <SectionLabel as="h2">
          {t(kind === 'tasks' ? 'library.pickTasks' : 'library.pickRewards')}
        </SectionLabel>
        <span className="text-sm tabular-nums text-content-muted">
          {selected.length} / {selectable}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <Pill
          pressed={allSelected}
          disabled={selectable === 0}
          onClick={() => act(allSelected ? { kind: 'none' } : { kind: 'all' })}
        >
          {t('library.all')}
        </Pill>
        <Pill pressed={view === 'categories'} onClick={() => setView('categories')}>
          {t('library.byCategory')}
        </Pill>
        <Pill pressed={view === 'items'} onClick={() => setView('items')}>
          {t('library.oneByOne')}
        </Pill>
      </div>

      {offered.length === 0 ? (
        <p className="rounded-card border border-dashed border-border px-4 py-3 text-sm text-content-muted">
          {t('library.empty')}
        </p>
      ) : view === 'categories' ? (
        <LibraryCategoryList
          kind={kind}
          items={offered}
          owned={owned}
          selected={selected}
          onToggle={(key, on) => act({ kind: 'category', key, on })}
        />
      ) : (
        <>
          <LibraryFilters kind={kind} items={offered} filter={filter} onChange={setFilter} />
          <LibraryItemList
            kind={kind}
            items={offered.filter((item) => matchesLibraryFilter(item, filter))}
            owned={owned}
            selected={selected}
            onToggle={(id, on) => act({ kind: 'item', id, on })}
          />
        </>
      )}

      <p className="text-sm text-content-muted">
        {t('library.selected', { items: formatItems(locale, selected.length, kind) })}
      </p>
    </section>
  );
}

function Pill({
  pressed,
  disabled = false,
  onClick,
  children,
}: {
  pressed: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'rounded-full border px-3 py-1.5 text-sm transition-colors disabled:opacity-50',
        pressed ? 'border-accent bg-accent text-white' : 'border-border bg-surface text-content',
      )}
    >
      {children}
    </button>
  );
}
