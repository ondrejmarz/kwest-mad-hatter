import { useMemo, useState } from 'react';

import { canInitiatePairPick, canPickTaskNow, canReserveTask } from '../../domain/eligibility';
import { libraryStateOf } from '../../domain/libraryProposal';
import type { Task } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { localize } from '../../i18n/localize';
import { csCollator } from '../../lib/collator';
import { taskTypeKey } from '../../lib/group';
import { usePersistentState } from '../../platform/storage/usePersistentState';
import { CardGrid } from '../../ui/CardGrid';
import { EmptyState } from '../../ui/EmptyState';
import { Spinner } from '../../ui/Spinner';
import { ProposalsSection, useGroupLibraryProposals, useProposeActions } from '../proposals';
import {
  HeadingActions,
  useCatalogTasks,
  useOpenScreen,
  useReservationCounts,
  useSession,
} from '../session';

import { TaskActionsSheet } from './components/TaskActionsSheet';
import { TaskCard } from './components/TaskCard';
import { TaskListToolbar } from './components/TaskListToolbar';
import { taskCategories, taskComparator, type TaskSort } from './taskList';
import { TASK_LIST_KEYS } from './taskListFocus';
import { useTaskWorld } from './useTaskWorld';

/**
 * Task catalog (spec 9.2): category filter, sort, availability toggles. A tap on a task offers what
 * can be done with it, each on a screen of its own; an organizer adds one with "+" or copies some in
 * from the library (spec 4), both on the heading's row. Above the list wait the proposals (spec 5):
 * every one for an organizer, the own ones for a player, who proposes from the heading. Players see only
 * active tasks; an admin also sees the inactive ones, greyed out at the end, so a deactivated task
 * can be reopened and switched back on.
 */
export function TasksScreen() {
  const { t, locale } = useTranslation();
  const { role } = useSession();
  const tasksState = useCatalogTasks();
  const world = useTaskWorld();
  const countsState = useReservationCounts();
  const openScreen = useOpenScreen();
  const isAdmin = role === 'admin';
  const proposeActions = useProposeActions('task');
  const libraryProposals = useGroupLibraryProposals();

  const [sort, setSort] = usePersistentState<TaskSort>(TASK_LIST_KEYS.sort, 'nameAsc');
  // One filter value: '' (all), a task-type key (`@type:*`), or a category tag's `cs` — types and
  // categories share the one dropdown (spec 9.2).
  const [category, setCategory] = usePersistentState(TASK_LIST_KEYS.category, '');
  // Two independent availability filters (spec 9.2): reservable for the next round
  // (`canReserveTask`) and takeable in the current one. The current round covers both paths — a solo
  // grab (`canPickTaskNow`) and a pair invite (`canInitiatePairPick`) — so pairs aren't wrongly
  // hidden; groups stay reservation-only. Checked together, a task must pass both. The inbox may set
  // all three filters before it sends the player here (`focusTaskList`).
  const [availToday, setAvailToday] = usePersistentState(TASK_LIST_KEYS.availToday, false);
  const [availTomorrow, setAvailTomorrow] = usePersistentState(TASK_LIST_KEYS.availTomorrow, false);
  const [actingId, setActingId] = useState<string | null>(null);

  const { settings, myPlayer, takenBy } = world;
  // A pair task counts as reserved for an accepted invitee too, so both members see it as theirs —
  // not as someone else's "interest" (spec 7).
  const myReservedTaskId = world.reservation?.taskId ?? world.acceptedInvite?.taskId ?? null;
  const allTasks = useMemo(
    () =>
      tasksState.status === 'ready' ? tasksState.data.filter((task) => isAdmin || task.active) : [],
    [tasksState, isAdmin],
  );
  const categories = useMemo(() => taskCategories(allTasks, locale), [allTasks, locale]);

  const filtered = useMemo(() => {
    const compare = taskComparator(sort, locale);
    return allTasks
      .filter(
        (task) =>
          category === '' ||
          task.categories.some((tag) => tag.cs === category) ||
          taskTypeKey(task.minPlayers, task.maxPlayers) === category,
      )
      .filter((task) => {
        if (settings === null || myPlayer === null) return true;
        if (availTomorrow && !canReserveTask(myPlayer, task, settings).ok) return false;
        if (
          availToday &&
          !canPickTaskNow(myPlayer, task, settings, takenBy).ok &&
          !canInitiatePairPick(myPlayer, task, settings, takenBy).ok
        ) {
          return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          Number(!a.active) - Number(!b.active) ||
          compare(a, b) ||
          csCollator.compare(localize(a.name, locale), localize(b.name, locale)),
      );
  }, [allTasks, category, availToday, availTomorrow, sort, settings, myPlayer, takenBy, locale]);

  if (tasksState.status === 'loading') {
    return (
      <div className="flex justify-center py-10">
        <Spinner />
      </div>
    );
  }
  if (tasksState.status === 'error') {
    return <EmptyState title={t('common.somethingWrong')} description={t('common.retry')} />;
  }

  // Live status of a task, all from public data: who holds it in the current round and whether it
  // carries a reservation for the next one (mine vs. another player's interest, the latter an
  // existence-only count with my own reservation subtracted).
  // The live task, so the sheet follows a change made meanwhile.
  const acting = allTasks.find((task) => task.id === actingId) ?? null;
  const reservationCounts =
    countsState.status === 'ready' && countsState.data ? countsState.data.counts : {};
  const statusFor = (
    task: Task,
  ): { mine: boolean; taken: boolean; reserved: boolean; interestCount: number } => {
    const reserved = myReservedTaskId === task.id;
    return {
      mine: myPlayer?.activeTask?.taskId === task.id,
      taken: takenBy.has(task.id),
      reserved,
      interestCount: (reservationCounts[task.id] ?? 0) - (reserved ? 1 : 0),
    };
  };

  return (
    <section className="flex flex-col gap-6">
      <HeadingActions
        actions={
          isAdmin
            ? [
                {
                  icon: 'library',
                  label: t('library.addTitle'),
                  onClick: () => openScreen('/tasks/library'),
                },
                { icon: 'plus', label: t('tasks.add'), onClick: () => openScreen('/tasks/new') },
              ]
            : proposeActions
        }
      />
      <ProposalsSection kind="task" />
      <div className="flex flex-col gap-3">
        <TaskListToolbar
          sort={sort}
          onSortChange={setSort}
          category={category}
          onCategoryChange={setCategory}
          categories={categories}
          availToday={availToday}
          onAvailTodayChange={setAvailToday}
          availTomorrow={availTomorrow}
          onAvailTomorrowChange={setAvailTomorrow}
          showAvailability={myPlayer !== null}
        />

        {filtered.length === 0 ? (
          <EmptyState title={t('nav.tasks')} description={t('tasks.empty')} />
        ) : (
          <CardGrid>
            {filtered.map((task) => (
              <TaskCard key={task.id} task={task} {...statusFor(task)} onOpen={setActingId} />
            ))}
          </CardGrid>
        )}
      </div>

      {acting !== null && (
        <TaskActionsSheet
          task={acting}
          world={world}
          isAdmin={isAdmin}
          libraryState={isAdmin ? libraryStateOf(acting, libraryProposals) : null}
          onClose={() => setActingId(null)}
        />
      )}
    </section>
  );
}
