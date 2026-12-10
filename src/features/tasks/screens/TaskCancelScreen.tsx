import { db } from '../../../data/firebase';
import { cancelReservation } from '../../../data/transactions/cancelReservation';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';

import {
  TaskActionFrame,
  TaskNote,
  type TaskScreenContext,
  TaskWarning,
  useTaskAction,
} from './TaskActionFrame';

/**
 * Cancelling the reservation a task holds for the next round (spec 7): the player's own, or a pair
 * they accepted. A pair is done together or not at all, so cancelling it cancels it for both.
 */
export function TaskCancelScreen() {
  const { t } = useTranslation();
  return (
    <TaskActionFrame title={() => t('tasks.cancelReservation')}>
      {(context) => <CancelForm {...context} />}
    </TaskActionFrame>
  );
}

function CancelForm({ options, world }: TaskScreenContext) {
  const { t } = useTranslation();
  const { busy, error, run } = useTaskAction();
  const turnusId = world.turnus?.id ?? '';
  const { current } = options;

  if (options.locked) return <TaskNote>{t('tasks.dayLocked')}</TaskNote>;
  if (!options.reservedHere || current === null) {
    return <TaskNote>{t('tasks.notReserved')}</TaskNote>;
  }

  return (
    <>
      <Button
        variant="danger"
        disabled={busy}
        onClick={() =>
          run(() => cancelReservation(db, turnusId, current.playerId, world.myPlayer.id))
        }
      >
        {t('tasks.cancelReservation')}
      </Button>
      {options.cancelsPair && <TaskWarning>{t('tasks.pairCancelsBoth')}</TaskWarning>}
      {error}
    </>
  );
}
