import { useMemo } from 'react';

import type { Day, PlayerId } from '../../../domain/ids';
import type { Player } from '../../../domain/types';
import { usePersistentState } from '../../../platform/storage/usePersistentState';

/** The ticks as stored: the round they belong to, and a `player/task` key for each. */
interface StoredTicks {
  readonly day: number;
  readonly done: readonly string[];
}

function tickKey(player: Player): string | null {
  return player.activeTask === null ? null : `${player.id}/${player.activeTask.taskId}`;
}

/**
 * Who the admin has ticked as done in the round being evaluated (spec 6), kept on this device, so a
 * dialog closed by mistake or an app the phone killed mid-evaluation picks up where it left off. A
 * tick names the task the player held, so it never carries over to a task they switched to in the
 * meantime, and ticks from an earlier round are ignored.
 */
export function useEvaluationTicks(turnusId: string, day: Day, players: readonly Player[]) {
  const [stored, setStored] = usePersistentState<StoredTicks | null>(
    `kwest.eval.ticks.${turnusId}`,
    null,
  );

  const completed = useMemo((): ReadonlySet<PlayerId> => {
    const done = new Set(stored?.day === day && Array.isArray(stored.done) ? stored.done : []);
    return new Set(
      players
        .filter((player) => {
          const key = tickKey(player);
          return key !== null && done.has(key);
        })
        .map((player) => player.id),
    );
  }, [stored, day, players]);

  const setCompleted = (ids: ReadonlySet<PlayerId>): void => {
    const done = players
      .filter((player) => ids.has(player.id))
      .flatMap((player) => tickKey(player) ?? []);
    setStored({ day, done });
  };

  return { completed, setCompleted, clear: () => setStored(null) };
}
