import { db } from '../../../data/firebase';
import { setCategories } from '../../../data/transactions/setCategories';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Card } from '../../../ui/Card';
import { ChoicePills } from '../../../ui/ChoicePills';

/** One selectable entry in a picker: a real category tag (`key` = its `cs`) or a task type key. */
export interface CategoryOption {
  readonly key: string;
  readonly label: string;
}

/**
 * What is open in one round (spec 9.4), the current one (players without a task can still pick) or
 * the next (reservations), as pills like a punishment's targets. Each option is a real category tag
 * or one of the three task types (`@type:*`), which gate exactly like a tag, so "open all pairs next
 * round" is a tap like any category. At evaluation the next round's set rolls into the current one's
 * and the next resets. The pills follow the group's snapshot, so an offline tap (which
 * `setCategories` refuses) simply leaves them as they were.
 */
export function CategoryPicker({
  turnusId,
  field,
  title,
  hint,
  options,
  selected,
}: {
  turnusId: string;
  field: 'nextDay' | 'currentDay';
  title: string;
  hint: string;
  options: readonly CategoryOption[];
  selected: readonly string[];
}) {
  const { t } = useTranslation();
  return (
    <Card className="flex flex-col gap-3">
      <div>
        <h2 className="font-semibold text-content">{title}</h2>
        <p className="mt-1 text-sm text-content-muted">
          {options.length === 0 ? t('catalog.noCategories') : hint}
        </p>
      </div>
      {options.length > 0 && (
        <ChoicePills
          ariaLabel={title}
          options={options.map((option) => ({ id: option.key, label: option.label }))}
          // Keys of categories no task carries any more are kept as they are.
          selected={selected}
          max={options.length + selected.length}
          onChange={(next) => void setCategories(db, turnusId, { [field]: [...next] })}
        />
      )}
    </Card>
  );
}
