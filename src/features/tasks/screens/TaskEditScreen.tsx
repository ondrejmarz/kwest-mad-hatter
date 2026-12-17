import { Navigate, useParams } from 'react-router-dom';

import { createTask, type TaskFields, updateTask } from '../../../data/catalogAdmin';
import { db } from '../../../data/firebase';
import { deriveReward } from '../../../domain/coins';
import { editMarksModified } from '../../../domain/library';
import type { Task } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Card } from '../../../ui/Card';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { useCatalogTasks, useSession } from '../../session';
import { TaskForm } from '../components/TaskForm';

const BACK = '/tasks';

/**
 * "Nový úkol" (`/tasks/new`) and "Upravit úkol" (`/tasks/:taskId/edit`), an organizer's screens. A
 * task that is gone goes back to the list.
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
  const gone = !creating && tasksState.status !== 'loading' && task === null;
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
  const initial: TaskFields | null =
    task === null
      ? null
      : { ...task, manualCoins: task.coinReward !== deriveReward(task.difficulty) };

  const save = (fields: TaskFields): void => {
    if (task === null) void createTask(db, turnusId, fields);
    else void updateTask(db, turnusId, task.id, fields, editMarksModified(task, fields));
    goBack();
  };

  return <TaskForm initial={initial} onSubmit={save} />;
}
