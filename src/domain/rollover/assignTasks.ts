import { invariant } from '../../lib/invariant';
import { buildActiveTask } from '../activeTask';
import type { PlayerId, TaskId } from '../ids';
import type { ActiveTask, Task } from '../types';

import type { Claim, ClaimOutcome } from './types';

export interface AssignmentResult {
  readonly activeTaskById: ReadonlyMap<PlayerId, ActiveTask>;
  /** Every claim with the claim that took its task, in the order they were walked. */
  readonly outcomes: readonly ClaimOutcome[];
}

/**
 * Step 3.4 (spec 6): walk claims in order and hand each a still-free task. A group wins for all
 * its members, each with the full reward and the others listed as partners; losers fall through
 * with no task and pick up `needsPick` back in `resolveRollover`.
 */
export function assignTasks(
  sortedClaims: readonly Claim[],
  tasksById: ReadonlyMap<TaskId, Task>,
  nameById: ReadonlyMap<PlayerId, string>,
): AssignmentResult {
  const activeTaskById = new Map<PlayerId, ActiveTask>();
  const winnerByTask = new Map<TaskId, Claim>();
  const outcomes: ClaimOutcome[] = [];

  for (const claim of sortedClaims) {
    const winner = winnerByTask.get(claim.taskId);
    if (winner !== undefined) {
      outcomes.push({ claim, winner });
      continue;
    }

    const task = tasksById.get(claim.taskId);
    invariant(task !== undefined, 'a claimed task exists in the catalog');
    winnerByTask.set(claim.taskId, claim);
    outcomes.push({ claim, winner: claim });

    for (const playerId of claim.playerIds) {
      const partners = claim.playerIds
        .filter((id) => id !== playerId)
        .map((id) => ({ id, name: nameOf(nameById, id) }));
      activeTaskById.set(playerId, buildActiveTask(task, partners));
    }
  }

  return { activeTaskById, outcomes };
}

function nameOf(nameById: ReadonlyMap<PlayerId, string>, playerId: PlayerId): string {
  const name = nameById.get(playerId);
  invariant(name !== undefined, 'every approved player has a name');
  return name;
}
