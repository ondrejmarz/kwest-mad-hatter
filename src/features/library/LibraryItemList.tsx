import { useMemo } from 'react';

import { useTranslation } from '../../i18n/LocaleProvider';
import { localize } from '../../i18n/localize';
import { categoryLabel } from '../../lib/category';
import { CoinAmount } from '../../ui/CoinAmount';

import { LibraryCheckRow } from './LibraryCheckRow';
import {
  type LibraryKind,
  libraryKeyLabel,
  type LibraryListItem,
  SYNTHETIC_KEYS,
} from './libraryItems';

const LIST = 'divide-y divide-border rounded-card border border-border bg-surface-raised';

/** The picker's one-by-one list: each item with its tags, its type or form, and its coins. */
export function LibraryItemList({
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
  onToggle: (id: string, on: boolean) => void;
}) {
  const { t, locale } = useTranslation();
  const noTags = useMemo(() => new Map(), []);
  const chosen = new Set(selected);
  if (items.length === 0) {
    return <p className="text-sm text-content-muted">{t('library.noMatch')}</p>;
  }
  return (
    <div className={LIST}>
      {items.map((item) => {
        const has = owned.has(item.id);
        const kindKey = item.keys.find((key) => SYNTHETIC_KEYS[kind].includes(key));
        const meta = [
          ...(has ? [t('library.inGroup')] : []),
          ...item.categories.map((tag) => categoryLabel(localize(tag, locale))),
          ...(kindKey === undefined ? [] : [libraryKeyLabel(kindKey, noTags, t, locale)]),
        ].join(' · ');
        return (
          <LibraryCheckRow
            key={item.id}
            checked={chosen.has(item.id)}
            disabled={has}
            onChange={(on) => onToggle(item.id, on)}
            label={localize(item.name, locale)}
            detail={meta}
            trailing={<CoinAmount amount={item.coins} signed={kind === 'tasks'} />}
          />
        );
      })}
    </div>
  );
}
