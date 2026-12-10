import { type ReactNode, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import type { DomainError } from '../../../domain/errors';
import type { Player, Task, TurnusSettings } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import type { Result } from '../../../lib/result';
import { Card } from '../../../ui/Card';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { useCatalogTasks } from '../../session';
import { TaskDialogHeader } from '../components/TaskDialogHeader';
import { taskErrorKey } from '../taskErrorKey';
import { type TaskOptions, taskOptions } from '../taskOptions';
import { type TaskWorld, useTaskWorld } from '../useTaskWorld';

export const TASKS = '/tasks';

export interface TaskScreenContext {
  readonly task: Task;
  readonly options: TaskOptions;
  readonly world: TaskWorld & { readonly myPlayer: Player; readonly settings: TurnusSettings };
}

/**
 * The frame of a task's action screen (take, reserve, cancel): the task in full on a card, then what
 * the action asks. A task that is gone, or a device with no character, goes back to the list.
 */
export function TaskActionFrame({
  title,
  children,
}: {
  title: (options: TaskOptions | null) => string;
  children: (context: TaskScreenContext) => ReactNode;
}) {
  const { taskId } = useParams();
  const tasksState = useCatalogTasks();
  const world = useTaskWorld();
  const task =
    tasksState.status === 'ready'
      ? (tasksState.data.find((candidate) => candidate.id === taskId) ?? null)
      : null;
  const loading = tasksState.status === 'loading' || !world.loaded;
  const { myPlayer, settings } = world;
  const context =
    task !== null && myPlayer !== null && settings !== null
      ? {
          task,
          options: taskOptions(task, { ...world, myPlayer, settings }),
          world: { ...world, myPlayer, settings },
        }
      : null;
  if (!loading && context === null) return <Navigate to={TASKS} replace />;
  return (
    <SubScreen title={title(context?.options ?? null)} backTo={TASKS} loading={context === null}>
      {context !== null && (
        <Card>
          <TaskDialogHeader task={context.task} />
          <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
            {children(context)}
          </div>
        </Card>
      )}
    </SubScreen>
  );
}

/** A plain line on why the action can't go ahead (now). */
export function TaskNote({ children }: { children: ReactNode }) {
  return <p className="text-sm text-content-muted">{children}</p>;
}

/** A warning under the button that costs a partner their pair. */
export function TaskWarning({ children }: { children: ReactNode }) {
  return <p className="text-sm text-warning">{children}</p>;
}

/**
 * Runs a task action one at a time, going back to the list once it went through and turning a
 * failure into its own message (a taken task, a locked round…) rather than a blanket "offline".
 */
export function useTaskAction(): {
  busy: boolean;
  error: ReactNode;
  fail: (message: string) => void;
  run: (action: () => Promise<Result<void, DomainError>>) => void;
} {
  const { t } = useTranslation();
  const goBack = useGoBack(TASKS);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const run = (action: () => Promise<Result<void, DomainError>>): void => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    void action()
      .then((result) => {
        if (result.ok) {
          goBack();
          return;
        }
        setMessage(t(taskErrorKey(result.error)));
        setBusy(false);
      })
      .catch(() => {
        setMessage(t('common.somethingWrong'));
        setBusy(false);
      });
  };

  return { busy, error: <FormError message={message} />, fail: setMessage, run };
}
