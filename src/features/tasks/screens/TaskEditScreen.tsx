import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { createTask, type TaskFields, updateTask } from '../../../data/catalogAdmin';
import { deleteGroupTask } from '../../../data/deletions';
import { db } from '../../../data/firebase';
import { deriveReward } from '../../../domain/coins';
import { editMarksModified } from '../../../domain/library';
import { authorOf } from '../../../domain/proposal';
import type { Task } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { Card } from '../../../ui/Card';
import { DeleteCard } from '../../../ui/DeleteCard';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import {
  useCatalogTasks,
  useMyPlayer,
  usePlayers,
  useReservationCounts,
  useSession,
} from '../../session';
import { TaskForm } from '../components/TaskForm';

const BACK = '/tasks';

/**
 * "Nový úkol" (`/tasks/new`) and "Upravit úkol" (`/tasks/:taskId/edit`), an organizer's screens. A
 * task that is gone goes back to the list. Under an existing task's card the organizer deletes it.
 */
export function TaskEditScreen() {
  const { t } = useTranslation();
  const { taskId } = useParams();
  const { turnus, role } = useSession();
  const tasksState = useCatalogTasks();
  const creating = taskId === undefined;
  const task =
    !creating && tasksState.status === 'ready'
      ? (tasksState.data.find((candidate) => candidate.id === taskId) ?? null)
      : null;
  // A task this screen deleted is on its way back already; it must not redirect a second time.
  const [deleting, setDeleting] = useState(false);
  const gone = !creating && tasksState.status !== 'loading' && task === null && !deleting;
  if (role !== 'admin' || gone) return <Navigate to={BACK} replace />;
  return (
    <SubScreen
      title={t(creating ? 'tasks.createTitle' : 'tasks.editTitle')}
      backTo={BACK}
      loading={turnus === null || (!creating && task === null)}
    >
      {turnus !== null && (creating || task !== null) && (
        <Card>
          <TaskEditForm task={task} turnusId={turnus.id} />
        </Card>
      )}
      {turnus !== null && task !== null && (
        <TaskDeletion task={task} turnusId={turnus.id} onDelete={() => setDeleting(true)} />
      )}
    </SubScreen>
  );
}

/**
 * Saves to the local cache and syncs once online. `Task` carries no `manualCoins`, so on open it is
 * inferred: coins that differ from the formula were overridden. Changing what a copy from the
 * library says marks it edited in the group (spec 4).
 */
function TaskEditForm({ task, turnusId }: { task: Task | null; turnusId: string }) {
  const goBack = useGoBack(BACK);
  const author = authorOf(useMyPlayer());
  const initial: TaskFields | null =
    task === null
      ? null
      : { ...task, manualCoins: task.coinReward !== deriveReward(task.difficulty) };

  const save = (fields: TaskFields): void => {
    if (task === null) void createTask(db, turnusId, fields, author);
    else void updateTask(db, turnusId, task.id, fields, editMarksModified(task, fields));
    goBack();
  };

  return <TaskForm initial={initial} onSubmit={save} />;
}

/**
 * Deletes the task from the group only, never from the library (spec 9.4). It says up front whether
 * the library can bring it back, that whoever holds it now still finishes it, and how many
 * reservations for the next round lapse with it.
 */
function TaskDeletion({
  task,
  turnusId,
  onDelete,
}: {
  task: Task;
  turnusId: string;
  onDelete: () => void;
}) {
  const { t, locale } = useTranslation();
  const playersState = usePlayers();
  const countsState = useReservationCounts();
  const goBack = useGoBack(BACK);
  const held =
    playersState.status === 'ready' &&
    playersState.data.some((player) => player.activeTask?.taskId === task.id);
  const reservations =
    countsState.status === 'ready' && countsState.data !== null
      ? (countsState.data.counts[task.id] ?? 0)
      : 0;

  const remove = (): void => {
    onDelete();
    goBack();
    void deleteGroupTask(db, turnusId, task.id);
  };

  return (
    <DeleteCard
      label={t('deletion.deleteTask')}
      confirmLabel={t('deletion.confirm')}
      onConfirm={remove}
    >
      <p>
        {t('deletion.taskGroup', { name: localize(task.name, locale) })}{' '}
        {t(task.origin === 'library' ? 'deletion.taskFromLibrary' : 'deletion.taskOwn')}
      </p>
      {held && <p>{t('deletion.taskHeld')}</p>}
      {reservations > 0 && <p>{t('deletion.taskReservations', { count: reservations })}</p>}
    </DeleteCard>
  );
}
