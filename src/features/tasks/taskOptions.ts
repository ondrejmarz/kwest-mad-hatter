import { pairPartnerOf } from '../../domain/activeTask';
import {
  canInitiatePairPick,
  canPickTaskNow,
  canReserveTask,
  hasUsedTask,
} from '../../domain/eligibility';
import type { TaskId } from '../../domain/ids';
import { reservationMembers } from '../../domain/reservation';
import type { Player, Reservation, Task, TurnusSettings } from '../../domain/types';
import type { TranslationKey } from '../../i18n/translate';
import { taskType } from '../../lib/group';

import { taskErrorKey } from './taskErrorKey';

export interface TaskOptions {
  readonly isPair: boolean;
  /** The round is locked: no task action at all, not even a cancel (spec 7). */
  readonly locked: boolean;
  /** The player's reservation for the next round: their own, or a pair they accepted. */
  readonly current: Reservation | null;
  /** That reservation is this task. */
  readonly reservedHere: boolean;
  readonly canReserve: boolean;
  /** The task can be taken for the current round, a pair once the partner accepts. */
  readonly canTake: boolean;
  /** Taking it swaps the task the player already holds this round. */
  readonly switching: boolean;
  /** Free to take, but the group forbids swapping the task the player holds this round. */
  readonly switchBlocked: boolean;
  /** Who can be invited to the pair, never someone who has already had this task. */
  readonly partnerCandidates: readonly Player[];
  /** Cancelling or replacing the reservation cancels a pair for the partner too. */
  readonly cancelsPair: boolean;
  /** The partner who loses the current round's pair task when the player switches away. */
  readonly leftPartnerName: string | null;
  /** Why the task can't be taken for the current round, when it can't. */
  readonly takeBlock: TranslationKey | null;
  /** Why the task can't be reserved for the next round, unless it is the reserved one. */
  readonly reason: TranslationKey | null;
}

/**
 * What a player can do with a task (spec 7), shared by the task's actions and the screens they open.
 * A solo or group task is reserved individually, a pair with one partner who still has to accept. A
 * solo task can be taken for the current round first-come, a pair once the partner accepts; groups
 * are reservation-only. A pair is done together or not at all, so cancelling or replacing a pair
 * reservation, or switching away from a pair task, costs the partner theirs too.
 */
export function taskOptions(
  task: Task,
  world: {
    readonly myPlayer: Player;
    readonly settings: TurnusSettings;
    readonly candidates: readonly Player[];
    readonly reservation: Reservation | null;
    readonly acceptedInvite: Reservation | null;
    readonly takenBy: ReadonlyMap<TaskId, string>;
  },
): TaskOptions {
  const { myPlayer, settings, takenBy } = world;
  const isPair = taskType(task.minPlayers, task.maxPlayers) === 'pair';
  const eligible = canReserveTask(myPlayer, task, settings);
  const current = world.reservation ?? world.acceptedInvite;
  const reservedHere = current !== null && current.taskId === task.id;
  const isMyTaskToday = myPlayer.activeTask?.taskId === task.id;
  const pickToday = canPickTaskNow(myPlayer, task, settings, takenBy);
  const pairToday = canInitiatePairPick(myPlayer, task, settings, takenBy);
  const partnerCandidates = world.candidates.filter((candidate) => !hasUsedTask(candidate, task));
  const canTake =
    !isMyTaskToday && (isPair ? pairToday.ok && partnerCandidates.length > 0 : pickToday.ok);
  const canReserve = eligible.ok && !reservedHere;
  const takeCheck = isPair ? pairToday : pickToday;
  const takeBlock: TranslationKey | null = canTake
    ? null
    : !takeCheck.ok
      ? taskErrorKey(takeCheck.error)
      : isPair && partnerCandidates.length === 0
        ? 'tasks.noPartners'
        : null;

  const reason: TranslationKey | null =
    reservedHere || canReserve
      ? null
      : eligible.ok || eligible.error.code === 'TASK_ALREADY_USED_BY_PLAYER'
        ? 'tasks.reasonUsed'
        : eligible.error.code === 'TASK_CATEGORY_CLOSED'
          ? 'tasks.reasonClosed'
          : 'tasks.reasonInactive';

  return {
    isPair,
    locked: settings.dayLocked,
    current,
    reservedHere,
    canReserve,
    canTake,
    switching: myPlayer.activeTask !== null,
    switchBlocked:
      !isMyTaskToday &&
      [pickToday, pairToday].some(
        (check) => !check.ok && check.error.code === 'TASK_SWITCH_DISABLED',
      ),
    partnerCandidates,
    cancelsPair: current !== null && reservationMembers(current).length > 1,
    leftPartnerName:
      pairPartnerOf(myPlayer.activeTask) !== null
        ? (myPlayer.activeTask?.partnerNames[0] ?? null)
        : null,
    takeBlock,
    reason,
  };
}
