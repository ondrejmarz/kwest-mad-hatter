import { useState } from 'react';

import type { Player } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { byName, csCollator } from '../../lib/collator';
import { byNumber, byText } from '../../lib/sort';
import { usePersistentState } from '../../platform/storage/usePersistentState';
import { Button } from '../../ui/Button';
import { CardGrid } from '../../ui/CardGrid';
import { EmptyState } from '../../ui/EmptyState';
import { Icon } from '../../ui/Icon';
import { Select } from '../../ui/Select';
import { Spinner } from '../../ui/Spinner';
import {
  usePlayers,
  useMyPlayer,
  usePurchases,
  useReservationCounts,
  useOpenScreen,
  useSession,
  useTurnus,
} from '../session';

import { PendingPlayersSection } from './components/PendingPlayersSection';
import { PlayerActionsSheet } from './components/PlayerActionsSheet';
import { PlayerChips } from './components/PlayerChips';
import type { FactFilter } from './components/PlayerFactCards';
import { selectPlayerFacts } from './components/PlayerFacts';
import { PlayerRow } from './components/PlayerRow';

const PLAYER_SORTS = ['nameAsc', 'nameDesc', 'coinsDesc', 'coinsAsc'] as const;
type PlayerSort = (typeof PLAYER_SORTS)[number];

const FACT_FILTERS: readonly FactFilter[] = ['all', 'tasks', 'rewards'];

function playerComparator(sort: PlayerSort): (a: Player, b: Player) => number {
  switch (sort) {
    case 'nameAsc':
      return byText((player) => player.name, 'asc');
    case 'nameDesc':
      return byText((player) => player.name, 'desc');
    case 'coinsDesc':
      return byNumber((player) => player.coins, 'desc');
    case 'coinsAsc':
      return byNumber((player) => player.coins, 'asc');
  }
}

/**
 * The players (spec 9.1): the own card first, then the sorted roster and the characters waiting for
 * approval. A tap on a card offers what the viewer may do with that character, each on a screen of
 * its own; "+" adds a character.
 */
export function PlayersScreen() {
  const { t } = useTranslation();
  const { turnus, role } = useSession();
  const turnusState = useTurnus();
  const playersState = usePlayers();
  const purchasesState = usePurchases();
  const countsState = useReservationCounts();
  const myPlayer = useMyPlayer();
  const isAdmin = role === 'admin';

  const [sort, setSort] = usePersistentState<PlayerSort>('kwest.players.sort', 'nameAsc');
  const [factFilter, setFactFilter] = usePersistentState<FactFilter>('kwest.players.facts', 'all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const openScreen = useOpenScreen();

  if (turnus === null) return null;
  const turnusId = turnus.id;

  if (playersState.status === 'loading') {
    return (
      <div className="flex justify-center py-10">
        <Spinner />
      </div>
    );
  }
  if (playersState.status === 'error') {
    return <EmptyState title={t('common.somethingWrong')} description={t('common.retry')} />;
  }

  const players = playersState.data;
  // Each card shows the rewards a player won and the punishments aimed at them, split out of the
  // public purchases (spec 9.1). `selectPlayerFacts` reads a player's slice; the row also derives
  // its "má odměnu" / "je terčem" chips from whether those slices are non-empty.
  const purchases = purchasesState.status === 'ready' ? purchasesState.data : [];
  // Only the latest evaluation's rewards belong on a card — `selectPlayerFacts` filters on the live
  // day, so a reward won yesterday shows today and then rolls off (the ledger keeps the history).
  const currentDay =
    turnusState.status === 'ready' && turnusState.data ? turnusState.data.currentDay : null;
  // Who holds a reservation for tomorrow — a public existence flag, no task revealed (spec 7).
  const reservedPlayers =
    countsState.status === 'ready' && countsState.data ? countsState.data.players : {};
  const publicProfiles =
    turnusState.status === 'ready' && turnusState.data ? turnusState.data.publicProfiles : false;
  // The live doc, so the sheet follows a change made meanwhile.
  const selected = players.find((player) => player.id === selectedId) ?? null;
  const approved = players.filter((player) => player.status === 'approved');
  const pending = players
    .filter((player) => player.status === 'pending')
    .sort(byName((p) => p.name));
  const compare = playerComparator(sort);
  const others = (
    myPlayer ? approved.filter((player) => player.id !== myPlayer.id) : approved
  ).sort((a, b) => compare(a, b) || csCollator.compare(a.name, b.name));

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <Select value={sort} onChange={(event) => setSort(event.target.value as PlayerSort)}>
            {PLAYER_SORTS.map((value) => (
              <option key={value} value={value}>
                {t(`sort.${value}`)}
              </option>
            ))}
          </Select>
          <Select
            value={factFilter}
            onChange={(event) => setFactFilter(event.target.value as FactFilter)}
          >
            {FACT_FILTERS.map((value) => (
              <option key={value} value={value}>
                {t(`players.facts.${value}`)}
              </option>
            ))}
          </Select>
        </div>
        <Button
          variant="secondary"
          size="icon"
          aria-label={t('players.addPlayer')}
          onClick={() => openScreen('/players/new')}
        >
          <Icon name="plus" className="h-5 w-5" />
        </Button>
      </div>

      {others.length === 0 && myPlayer === null ? (
        <EmptyState title={t('players.title')} description={t('players.empty')} />
      ) : (
        // The own card leads the list, a step apart from the others on a phone; on a wider screen it
        // simply takes the first place in the grid.
        <CardGrid>
          {myPlayer && (
            <div className="mb-1 md:mb-0">
              <PlayerRow
                player={myPlayer}
                mine
                hasReservation={reservedPlayers[myPlayer.id] === true}
                factFilter={factFilter}
                {...selectPlayerFacts(purchases, myPlayer.id, currentDay)}
                onOpen={setSelectedId}
              />
            </div>
          )}
          {others.map((player) => (
            <PlayerRow
              key={player.id}
              player={player}
              mine={false}
              hasReservation={reservedPlayers[player.id] === true}
              factFilter={factFilter}
              {...selectPlayerFacts(purchases, player.id, currentDay)}
              onOpen={setSelectedId}
            />
          ))}
        </CardGrid>
      )}

      <PendingPlayersSection pending={pending} isAdmin={isAdmin} turnusId={turnusId} />

      {selected !== null && (
        <PlayerActionsSheet
          player={selected}
          chips={
            <PlayerChips
              player={selected}
              mine={selected.id === myPlayer?.id}
              {...selectPlayerFacts(purchases, selected.id, currentDay)}
              hasReservation={reservedPlayers[selected.id] === true}
            />
          }
          mine={selected.id === myPlayer?.id}
          isAdmin={isAdmin}
          publicProfiles={publicProfiles}
          onClose={() => setSelectedId(null)}
        />
      )}
    </section>
  );
}
