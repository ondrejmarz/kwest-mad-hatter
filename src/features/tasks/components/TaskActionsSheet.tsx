import type { Task } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { ActionSheet, type SheetAction } from '../../../ui/ActionSheet';
import { useOpenScreen } from '../../session';
import { taskOptions } from '../taskOptions';
import type { TaskWorld } from '../useTaskWorld';

import { TaskDialogHeader } from './TaskDialogHeader';

/**
 * A tap on a task (spec 7): the task in full and what the player can do with it now, each on a
 * screen of its own: take it for the current round (or switch to it), reserve it for the next one,
 * or cancel the reservation it holds; an organizer also edits it. What can't be done says why. A
 * locked round allows no task action at all.
 */
export function TaskActionsSheet({
  task,
  world,
  isAdmin,
  onClose,
}: {
  task: Task;
  world: TaskWorld;
  isAdmin: boolean;
  onClose: () => void;
}) {
  const { t, locale } = useTranslation();
  const openScreen = useOpenScreen();
  const { myPlayer, settings } = world;
  const options =
    myPlayer !== null && settings !== null
      ? taskOptions(task, { ...world, myPlayer, settings })
      : null;
  const to = (screen: string) => () => openScreen(`/tasks/${task.id}/${screen}`);

  const actions: SheetAction[] = [];
  if (options !== null && !options.locked) {
    if (options.canTake) {
      actions.push({
        id: 'take',
        icon: 'take',
        label: t(
          options.isPair
            ? 'tasks.takePairToday'
            : options.switching
              ? 'tasks.switchNow'
              : 'tasks.takeNow',
        ),
        onSelect: to('take'),
      });
    }
    if (options.canReserve) {
      actions.push({
        id: 'reserve',
        icon: 'calendar',
        label: t('tasks.reserve'),
        onSelect: to('reserve'),
      });
    }
    if (options.reservedHere) {
      actions.push({
        id: 'cancel',
        icon: 'calendarOff',
        label: t('tasks.cancelReservation'),
        danger: true,
        onSelect: to('cancel'),
      });
    }
  }
  if (isAdmin) {
    actions.push({ id: 'edit', icon: 'pencil', label: t('tasks.editTitle'), onSelect: to('edit') });
  }

  const notes =
    options === null
      ? []
      : [
          options.reservedHere ? t('tasks.reserved') : null,
          options.locked ? t('tasks.dayLocked') : null,
          !options.locked && options.switchBlocked ? t('tasks.switchDisabled') : null,
          !options.locked && options.reason !== null ? t(options.reason) : null,
        ].filter((note): note is string => note !== null);

  return (
    <ActionSheet
      ariaLabel={localize(task.name, locale)}
      header={<TaskDialogHeader task={task} />}
      note={notes.length > 0 ? notes.map((note) => <p key={note}>{note}</p>) : undefined}
      actions={actions}
      onClose={onClose}
    />
  );
}
