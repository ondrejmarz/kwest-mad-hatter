import { useState } from 'react';

import type { ActiveTask, Player } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { cx } from '../../../lib/cx';
import { Checkbox } from '../../../ui/Checkbox';
import { CoinAmount } from '../../../ui/CoinAmount';

/**
 * One player holding a task, in the completion step: the tick with the name and the task (with the
 * partners of a pair or a group), the coins the settlement moves as ticked right now, and a toggle
 * that unfolds what the task asked for.
 */
export function CompletionRow({
  player,
  task,
  checked,
  delta,
  divider,
  onChange,
}: {
  player: Player;
  task: ActiveTask;
  checked: boolean;
  /** What the settlement moves for this player as currently ticked. */
  delta: number;
  /** A rule above the row, where the next task's players start. */
  divider: boolean;
  onChange: (checked: boolean) => void;
}) {
  const { t, locale } = useTranslation();
  const [open, setOpen] = useState(false);
  const taskName = localize(task.name, locale);
  const description = localize(task.description, locale);
  const detail =
    task.partnerNames.length === 0
      ? taskName
      : task.partnerNames.length === 1
        ? t('eval.taskWith', { task: taskName, name: task.partnerNames.join(', ') })
        : t('eval.taskWithGroup', { task: taskName, names: task.partnerNames.join(', ') });

  return (
    <li className={cx('py-2', divider && 'border-t border-border')}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Checkbox label={player.name} detail={detail} checked={checked} onChange={onChange} />
        </div>
        {description !== '' && (
          <button
            type="button"
            aria-label={t('eval.description')}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            // As tall as a comfortable tap, but pulled into the name's line so the row stays compact.
            className="-my-1.5 flex h-8 w-8 shrink-0 items-center justify-center text-content-muted"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={cx('h-4 w-4 transition-transform', open && 'rotate-180')}
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        )}
        {delta !== 0 && <CoinAmount amount={delta} signed className="shrink-0 text-sm" />}
      </div>
      {open && <p className="mt-1 pl-6 text-xs text-content-muted">{description}</p>}
    </li>
  );
}
