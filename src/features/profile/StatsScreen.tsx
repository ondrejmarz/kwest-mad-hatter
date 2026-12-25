import { Navigate } from 'react-router-dom';

import { type LeaderboardRow, rankLeaderboard } from '../../domain/leaderboard';
import { derivePlayerStats, type PlayerStats } from '../../domain/ledger';
import { useTranslation } from '../../i18n/LocaleProvider';
import { byName } from '../../lib/collator';
import { usePersistentState } from '../../platform/storage/usePersistentState';
import { Card } from '../../ui/Card';
import { Chip } from '../../ui/Chip';
import { CoinAmount } from '../../ui/CoinAmount';
import { Select } from '../../ui/Select';
import { Spinner } from '../../ui/Spinner';
import { SubScreen } from '../../ui/SubScreen';
import { useMyPlayer, usePlayers, useSession, useTurnus } from '../session';

import { LedgerEmpty } from './ledgerView';
import { usePlayerLedgers } from './useLedgers';

/** How many places a leaderboard shows. */
const LEADERBOARD_SIZE = 5;

/** The four stats in the order of the profile grid; the coin ones read as amounts. */
const STATS = [
  { key: 'tasksCompleted', coins: false },
  { key: 'rewardsWon', coins: false },
  { key: 'coinsEarned', coins: true },
  { key: 'coinsSpent', coins: true },
] as const satisfies readonly { key: keyof PlayerStats; coins: boolean }[];

type StatKey = (typeof STATS)[number]['key'];

const BACK = '/profile';

/**
 * The public-profiles leaderboard (spec 9.1), "Zobrazit více" on the profile's stats, a screen of
 * its own under Profil. One stat at a time, picked top right and remembered on the device: the best
 * five, equal values sharing a place. A viewer outside them takes the fifth row with their real
 * place; without a character it is just the top. Every approved player's ledger is read, and only
 * while this is open. With public profiles off it goes back to the profile.
 */
export function StatsScreen() {
  const turnusState = useTurnus();
  if (turnusState.status === 'ready' && turnusState.data?.publicProfiles !== true) {
    return <Navigate to={BACK} replace />;
  }
  return <Leaderboard />;
}

function Leaderboard() {
  const { t } = useTranslation();
  const { turnus } = useSession();
  const viewerId = useMyPlayer()?.id ?? null;
  const playersState = usePlayers();
  const [storedStat, setStat] = usePersistentState<StatKey>(
    'kwest.profile.leaderboard',
    'tasksCompleted',
  );
  const stat = STATS.find((candidate) => candidate.key === storedStat) ?? STATS[0];

  // Name order going in is the order of equal values coming out.
  const players =
    playersState.status === 'ready'
      ? playersState.data
          .filter((player) => player.status === 'approved')
          .sort(byName((player) => player.name))
      : [];
  const ledgers = usePlayerLedgers(
    turnus?.id ?? null,
    players.map((player) => player.id),
  );
  const names = new Map(players.map((player) => [player.id, player.name]));

  const board =
    ledgers.status === 'ready'
      ? rankLeaderboard(
          players.map((player) => ({
            playerId: player.id,
            value: derivePlayerStats(ledgers.data.get(player.id) ?? [])[stat.key],
          })),
          viewerId,
          LEADERBOARD_SIZE,
        )
      : null;

  const item = (row: LeaderboardRow) => (
    <LeaderboardItem
      key={row.playerId}
      row={row}
      name={names.get(row.playerId) ?? ''}
      mine={row.playerId === viewerId}
      coins={stat.coins}
    />
  );

  return (
    <SubScreen
      title={t('ledger.statsTitle')}
      backTo={BACK}
      action={
        <Select
          value={stat.key}
          onChange={(event) => setStat(event.target.value as StatKey)}
          aria-label={t('profile.pickStat')}
        >
          {STATS.map(({ key }) => (
            <option key={key} value={key}>
              {t(`ledger.${key}`)}
            </option>
          ))}
        </Select>
      }
    >
      {board !== null && board.top.length === 0 ? (
        <LedgerEmpty kind="stats" />
      ) : (
        <Card>
          {playersState.status === 'error' || ledgers.status === 'error' ? (
            <p className="py-2 text-sm text-content-muted">{t('common.somethingWrong')}</p>
          ) : board === null || playersState.status === 'loading' ? (
            <div className="flex justify-center py-6">
              <Spinner />
            </div>
          ) : (
            <ol className="flex flex-col divide-y divide-border">
              {board.top.map(item)}
              {board.viewer !== null && (
                <>
                  <li className="py-1 text-center text-xs text-content-muted">…</li>
                  {item(board.viewer)}
                </>
              )}
            </ol>
          )}
        </Card>
      )}
    </SubScreen>
  );
}

function LeaderboardItem({
  row,
  name,
  mine,
  coins,
}: {
  row: LeaderboardRow;
  name: string;
  mine: boolean;
  coins: boolean;
}) {
  const { t } = useTranslation();
  return (
    <li className="flex items-center gap-3 py-2">
      <span className="w-7 shrink-0 text-right text-sm font-semibold tabular-nums text-content-muted">
        {row.rank}.
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <span className="truncate text-content">{name}</span>
        {mine && <Chip tone="accent">{t('players.you')}</Chip>}
      </span>
      {coins ? (
        <CoinAmount amount={row.value} className="shrink-0" />
      ) : (
        <span className="shrink-0 font-semibold tabular-nums text-content">{row.value}</span>
      )}
    </li>
  );
}
