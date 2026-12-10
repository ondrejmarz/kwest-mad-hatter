import { useParams } from 'react-router-dom';

import type { Player } from '../../domain/types';

import { usePlayers } from './PlayersProvider';

/**
 * The live character a screen's address names (`:playerId`), so the screen follows what changes it
 * (coins, a rename, devices). Null once the roster has loaded without it: the screen then goes back.
 */
export function useRoutePlayer(): { readonly loading: boolean; readonly player: Player | null } {
  const { playerId } = useParams();
  const playersState = usePlayers();
  if (playersState.status !== 'ready') {
    return { loading: playersState.status === 'loading', player: null };
  }
  return {
    loading: false,
    player: playersState.data.find((player) => player.id === playerId) ?? null,
  };
}
