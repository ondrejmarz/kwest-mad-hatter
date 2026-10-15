import type { Task } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { categoryLabel } from '../../../lib/category';
import { formatGroupSize, taskType } from '../../../lib/group';
import { CardLayout } from '../../../ui/CardLayout';
import { Chip } from '../../../ui/Chip';
import { CoinAmount } from '../../../ui/CoinAmount';
import { DifficultyBar } from '../../../ui/DifficultyBar';

/**
 * The top of the task dialog (spec 9.2): the same card layout as the list row, name and the coin
 * reward top-right, category and pair/group chips, and the full (unclamped) description, with the
 * difficulty bar beside it in the panel's padding, where the card has it.
 */
export function TaskDialogHeader({ task }: { task: Task }) {
  const { t, locale } = useTranslation();
  const type = taskType(task.minPlayers, task.maxPlayers);
  return (
    <div className="relative">
      <CardLayout
        title={localize(task.name, locale)}
        topRight={<CoinAmount amount={task.coinReward} signed />}
        chips={
          <>
            {task.categories.map((category) => (
              <Chip key={category.cs}>{categoryLabel(localize(category, locale))}</Chip>
            ))}
            {type === 'pair' && <Chip tone="accent">{t('tasks.pairChip')}</Chip>}
            {type === 'group' && (
              <Chip tone="accent">
                {t('tasks.groupSize', { size: formatGroupSize(task.minPlayers, task.maxPlayers) })}
              </Chip>
            )}
          </>
        }
        {...(task.description.cs !== '' ? { description: localize(task.description, locale) } : {})}
        clampDescription={false}
      />
      <DifficultyBar value={task.difficulty} className="-right-3.5 bottom-0 top-0" />
    </div>
  );
}
