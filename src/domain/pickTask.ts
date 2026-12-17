import { err, ok, type Result } from '../lib/result';

import { buildActiveTask, pairPartnerOf } from './activeTask';
import { canPickTaskNow } from './eligibility';
import type { DomainError } from './errors';
import type { PlayerId, TaskId } from './ids';
import type { ActiveTask, Player, Task, TurnusSettings } from './types';

/**
 * Same-day task pick (spec 7): a player who has no task for today claims one first-come. Eligibility
 * is the pure `canPickTaskNow` (day unlocked, task active, its category open today, not already used
 * by this player, and not already taken today); on success we build the denormalized `ActiveTask`
 * snapshot to store on the player. Same-day picks are always solo — groups form through reservations.
 */
export function pickTaskNow(
  player: Player,
  task: Task,
  turnus: TurnusSettings,
  takenBy: ReadonlyMap<TaskId, string>,
): Result<ActiveTask, DomainError> {
  const eligible = canPickTaskNow(player, task, turnus, takenBy);
  if (!eligible.ok) return err(eligible.error);
  return ok(buildActiveTask(task, []));
}

/** What calling off a current-round pair task does: the task left, and the partner it frees too. */
export interface PairTaskLeave {
  readonly task: ActiveTask;
  /** The partner who loses the task as well; null when they no longer hold it. */
  readonly release: PlayerId | null;
}

/**
 * A member calls off the current round's pair task for both (spec 7): a pair is done together or not
 * at all, so both lose it and need a pick again. Only while the round is open, and only when tasks
 * may change mid-round, since both are then free to take another. `partner` is the other member as
 * stored now; one who has already moved on is left alone.
 */
export function leavePairTask(
  player: Player,
  partner: Player | null,
  turnus: TurnusSettings,
): Result<PairTaskLeave, DomainError> {
  if (turnus.dayLocked) return err({ code: 'DAY_LOCKED' });
  const task = player.activeTask;
  const partnerId = pairPartnerOf(task);
  if (task === null || partnerId === null) return err({ code: 'NOT_IN_PAIR' });
  if (!turnus.allowTaskSwitch) return err({ code: 'TASK_SWITCH_DISABLED' });
  const stillThere = partner?.id === partnerId && partner.activeTask?.taskId === task.taskId;
  return ok({ task, release: stillThere ? partnerId : null });
}
