import { useMemo } from 'react';

import type { LocalizedText } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { localize } from '../../i18n/localize';
import { categoryLabel } from '../../lib/category';
import { TYPE_OPTIONS } from '../../lib/group';
import { useCatalogTasks } from '../session';

/**
 * How an open-category key reads: a type key as its type's name, a real category as the catalog
 * names it in the current language, without its leading emoji.
 */
export function useCategoryLabel(): (key: string) => string {
  const { t, locale } = useTranslation();
  const tasksState = useCatalogTasks();
  const categories = useMemo(
    () =>
      new Map<string, LocalizedText>(
        (tasksState.status === 'ready' ? tasksState.data : []).flatMap((task) =>
          task.categories.map((category) => [category.cs, category] as const),
        ),
      ),
    [tasksState],
  );
  return (key) => {
    const type = TYPE_OPTIONS.find((option) => option.key === key);
    if (type !== undefined) return t(`tasks.${type.labelKey}`);
    const category = categories.get(key);
    return categoryLabel(category !== undefined ? localize(category, locale) : key);
  };
}
