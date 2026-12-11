import type { Turnus } from '../../../data/schemas/turnus';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { cx } from '../../../lib/cx';
import { Button } from '../../../ui/Button';
import { EmptyState } from '../../../ui/EmptyState';
import { Icon } from '../../../ui/Icon';

/**
 * "Zkopírovat ze skupiny" (spec 4): the group whose settings, tasks and rewards the new one takes,
 * switched-off items included. A group still being founded is no source.
 */
export function CopyStep({
  groups,
  selected,
  onSelect,
  onNext,
}: {
  groups: readonly Turnus[];
  selected: string | null;
  onSelect: (id: string) => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  if (groups.length === 0) return <EmptyState title={t('entry.empty')} />;
  return (
    <>
      <div
        role="radiogroup"
        aria-label={t('founding.copyFrom')}
        className="divide-y divide-border rounded-card border border-border bg-surface-raised"
      >
        {groups.map((group) => {
          const checked = group.id === selected;
          return (
            <button
              key={group.id}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => onSelect(group.id)}
              className="flex min-h-[56px] w-full items-center gap-3 px-4 py-2 text-left"
            >
              <Icon name="groups" className="h-5 w-5 shrink-0 text-content-muted" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-content">{group.name}</span>
                <span className="block text-xs text-content-muted">{group.slug}</span>
              </span>
              <Icon
                name="take"
                className={cx('h-5 w-5 shrink-0', checked ? 'text-accent' : 'text-transparent')}
              />
            </button>
          );
        })}
      </div>
      <Button onClick={onNext} disabled={selected === null}>
        {t('founding.next')}
      </Button>
    </>
  );
}
