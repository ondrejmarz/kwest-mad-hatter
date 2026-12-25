import { useMemo } from 'react';

import type { PlayerId } from '../../../domain/ids';
import type { Player } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Card } from '../../../ui/Card';
import { Section } from '../../../ui/Section';

import { completionList } from './completionList';
import { CompletionRow } from './CompletionRow';
import { NoTaskRow } from './NoTaskRow';

/**
 * Step 1 of the evaluation: tick who completed their task. Partners stand side by side, each row
 * shows what its tick does to the coins, and "Všichni splnili" ticks everyone at once, leaving only
 * the exceptions to untick ("Zrušit výběr" starts over). An unticked task counts as failed.
 */
export function CompletionStep({
  players,
  completed,
  deltas,
  onChange,
}: {
  /** The approved players, sorted by name. */
  players: readonly Player[];
  completed: ReadonlySet<PlayerId>;
  /** What the settlement moves for each player as currently ticked. */
  deltas: ReadonlyMap<PlayerId, number>;
  onChange: (completed: ReadonlySet<PlayerId>) => void;
}) {
  const { t } = useTranslation();
  const { units, withoutTask } = useMemo(() => completionList(players), [players]);
  const holders = units.flat();

  const toggle = (id: PlayerId, done: boolean): void => {
    const next = new Set(completed);
    if (done) next.add(id);
    else next.delete(id);
    onChange(next);
  };

  return (
    <Section
      title={t('eval.whoCompleted')}
      actions={
        holders.length > 0
          ? [
              {
                label: t('eval.allCompleted'),
                onClick: () => onChange(new Set(holders.map((player) => player.id))),
              },
              { label: t('eval.clearTicks'), onClick: () => onChange(new Set()) },
            ]
          : []
      }
    >
      <Card>
        <ul className="-my-2 [&>li:first-child]:border-t-0">
          {units.map((unit) =>
            unit.map((player, index) =>
              player.activeTask === null ? null : (
                <CompletionRow
                  key={player.id}
                  player={player}
                  task={player.activeTask}
                  checked={completed.has(player.id)}
                  delta={deltas.get(player.id) ?? 0}
                  divider={index === 0}
                  onChange={(done) => toggle(player.id, done)}
                />
              ),
            ),
          )}
          {withoutTask.map((player) => (
            <NoTaskRow key={player.id} player={player} delta={deltas.get(player.id) ?? 0} />
          ))}
        </ul>
      </Card>
    </Section>
  );
}
