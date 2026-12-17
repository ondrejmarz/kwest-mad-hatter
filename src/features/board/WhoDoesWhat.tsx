import type { Player } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { localize } from '../../i18n/localize';
import { byName, csCollator } from '../../lib/collator';
import { Section } from '../../ui/Section';
import { usePlayers } from '../session';

/**
 * "Kdo co dělá" on the board: the running round's tasks, each with whoever does it (a pair or a
 * group on one row), in the order of the task names, and last the players still without a task.
 * Only public facts: a player's task is on their card anyway.
 */
export function WhoDoesWhat() {
  const { t, locale } = useTranslation();
  const playersState = usePlayers();
  const players = (playersState.status === 'ready' ? playersState.data : [])
    .filter((player) => player.status === 'approved')
    .sort(byName((player) => player.name));
  if (players.length === 0) return null;

  const byTask = new Map<string, { task: string; players: Player[] }>();
  const idle: Player[] = [];
  for (const player of players) {
    const active = player.activeTask;
    if (active === null) {
      idle.push(player);
      continue;
    }
    const row = byTask.get(active.taskId);
    if (row !== undefined) row.players.push(player);
    else byTask.set(active.taskId, { task: localize(active.name, locale), players: [player] });
  }
  const rows = [...byTask.entries()].sort(([, a], [, b]) => csCollator.compare(a.task, b.task));
  const names = (list: readonly Player[]): string => list.map((player) => player.name).join(', ');

  return (
    <Section title={t('board.whoDoesWhat')}>
      <ul className="divide-y divide-border rounded-card border border-border bg-surface-raised px-4">
        {rows.map(([taskId, row]) => (
          <li key={taskId} className="flex items-baseline justify-between gap-3 py-2.5 text-sm">
            <span className="min-w-0 text-content">{names(row.players)}</span>
            <span className="max-w-[55%] text-right text-content-muted">{row.task}</span>
          </li>
        ))}
        {idle.length > 0 && (
          <li className="flex items-baseline justify-between gap-3 py-2.5 text-sm">
            <span className="min-w-0 text-content">{names(idle)}</span>
            <span className="shrink-0 text-right text-warning">{t('board.noTask')}</span>
          </li>
        )}
      </ul>
    </Section>
  );
}
