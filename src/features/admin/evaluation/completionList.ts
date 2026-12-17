import type { PlayerId } from '../../../domain/ids';
import type { Player } from '../../../domain/types';

export interface CompletionList {
  /** One entry per task held this round: the player doing it, or a pair or group side by side. */
  readonly units: readonly (readonly Player[])[];
  readonly withoutTask: readonly Player[];
}

/**
 * The players of the completion step (spec 6), from a list already sorted by name. Partners in a
 * pair or a group stand next to each other, so they are ticked together, at the place of whichever
 * comes first by name; players without a task come last. A partner only joins while they still
 * hold the same task.
 */
export function completionList(players: readonly Player[]): CompletionList {
  const placed = new Set<PlayerId>();
  const units: (readonly Player[])[] = [];
  for (const player of players) {
    const task = player.activeTask;
    if (task === null || placed.has(player.id)) continue;
    const unit = players.filter(
      (other) =>
        other.id === player.id ||
        (task.partnerIds.includes(other.id) &&
          !placed.has(other.id) &&
          other.activeTask?.taskId === task.taskId),
    );
    for (const member of unit) placed.add(member.id);
    units.push(unit);
  }
  return { units, withoutTask: players.filter((player) => player.activeTask === null) };
}
