import { Navigate } from 'react-router-dom';

import type { LocalizedText } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { categoryLabel } from '../../../lib/category';
import { csCollator } from '../../../lib/collator';
import { TYPE_OPTIONS } from '../../../lib/group';
import { SubScreen } from '../../../ui/SubScreen';
import { useCatalogTasks, useSession, useTurnus } from '../../session';

import { CategoryPicker } from './CategoryPicker';

const BACK = '/board';

/**
 * "Kategorie" (`/board/categories`), from the board's round card (spec 9.4): what is open in the
 * current round and in the next. The options are the three task types (`@type:*`) plus every real
 * tag, which gate alike.
 */
export function RoundCategoriesScreen() {
  const { t, locale } = useTranslation();
  const { turnus, role } = useSession();
  const turnusState = useTurnus();
  const tasksState = useCatalogTasks();
  if (role !== 'admin') return <Navigate to={BACK} replace />;
  const settings = turnusState.status === 'ready' ? turnusState.data : null;
  const tasks = tasksState.status === 'ready' ? tasksState.data : null;

  // Distinct category tags across tasks, keyed by their canonical `cs` identity.
  const categoryMap = new Map<string, LocalizedText>();
  for (const task of tasks ?? []) {
    for (const category of task.categories) {
      if (!categoryMap.has(category.cs)) categoryMap.set(category.cs, category);
    }
  }
  const categories = [...categoryMap.values()].sort((a, b) => csCollator.compare(a.cs, b.cs));
  const options =
    categories.length === 0
      ? []
      : [
          ...TYPE_OPTIONS.map((option) => ({
            key: option.key,
            label: t(`tasks.${option.labelKey}`),
          })),
          ...categories.map((category) => ({
            key: category.cs,
            label: categoryLabel(localize(category, locale)),
          })),
        ];

  return (
    <SubScreen
      title={t('admin.categories')}
      backTo={BACK}
      loading={turnus === null || settings === null || tasks === null}
    >
      {turnus !== null && settings !== null && (
        <>
          <CategoryPicker
            turnusId={turnus.id}
            field="currentDay"
            title={t('catalog.categoriesTodayTitle')}
            hint={t('catalog.categoriesTodayHint')}
            options={options}
            selected={settings.currentDayCategories}
          />
          <CategoryPicker
            turnusId={turnus.id}
            field="nextDay"
            title={t('catalog.categoriesTomorrowTitle')}
            hint={t('catalog.categoriesTomorrowHint')}
            options={options}
            selected={settings.nextDayCategories}
          />
        </>
      )}
    </SubScreen>
  );
}
