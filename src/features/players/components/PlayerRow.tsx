import { memo } from 'react';

import type { PurchaseDoc } from '../../../data/schemas/purchase';
import type { Player } from '../../../domain/types';
import { CoinAmount } from '../../../ui/CoinAmount';
import { ListCard } from '../../../ui/ListCard';

import { PlayerChips } from './PlayerChips';
import { type FactFilter, hasVisibleFacts, PlayerFactCards } from './PlayerFactCards';

/**
 * One player in the list (spec 9.1): name, status chips and coins. Below the bands come the shared
 * fact cards — task, won rewards, being a target, one card each — so a row shows the same facts (and
 * the same card shape) as the profile. Chips always state whether the player has a task, and flag a
 * won reward or being a target. A tap on the card offers what the viewer may do with the character.
 */
export const PlayerRow = memo(function PlayerRow({
  player,
  mine,
  won,
  targetedBy,
  hasReservation,
  factFilter,
  onOpen,
}: {
  player: Player;
  mine: boolean;
  won: readonly PurchaseDoc[];
  targetedBy: readonly PurchaseDoc[];
  hasReservation: boolean;
  /** Which nested fact cards to show (the roster's per-tab filter, spec 9.1). */
  factFilter: FactFilter;
  /** Called with the player's id, so the list can pass one stable callback to every row. */
  onOpen: (playerId: string) => void;
}) {
  return (
    <ListCard
      onClick={() => onOpen(player.id)}
      highlighted={mine}
      title={player.name}
      topRight={<CoinAmount amount={player.coins} />}
      chips={
        <PlayerChips
          player={player}
          mine={mine}
          won={won}
          targetedBy={targetedBy}
          hasReservation={hasReservation}
        />
      }
    >
      {hasVisibleFacts(player, won, targetedBy, factFilter) && (
        <div className="mt-3 flex flex-col gap-2">
          <PlayerFactCards player={player} won={won} targetedBy={targetedBy} filter={factFilter} />
        </div>
      )}
    </ListCard>
  );
});
