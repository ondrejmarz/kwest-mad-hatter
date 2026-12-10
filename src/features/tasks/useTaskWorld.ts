import { useMemo } from 'react';

import { toTurnusSettings, type Turnus } from '../../data/schemas/turnus';
import type { TaskId } from '../../domain/ids';
import type { Player, Reservation, TurnusSettings } from '../../domain/types';
import {
  useMyInvites,
  useMyPlayer,
  useMyReservation,
  usePlayers,
  useTaskClaims,
  useTurnus,
} from '../session';

import { takenInRoundBy } from './taskList';

export interface TaskWorld {
  /** False while the group or its players are still loading. */
  readonly loaded: boolean;
  readonly turnus: Turnus | null;
  readonly settings: TurnusSettings | null;
  readonly myPlayer: Player | null;
  readonly players: readonly Player[];
  /** Who this player could pair up with: the other approved characters. */
  readonly candidates: readonly Player[];
  readonly reservation: Reservation | null;
  /** A pair this player accepted; it counts as their reservation too (spec 7). */
  readonly acceptedInvite: Reservation | null;
  /** Who holds each task in the current round, the own task left out. */
  readonly takenBy: ReadonlyMap<TaskId, string>;
}

/**
 * Everything the task list and the task screens judge a task by: the round's settings, the player,
 * their reservation (their own, or a pair they accepted) and who holds which task this round.
 */
export function useTaskWorld(): TaskWorld {
  const turnusState = useTurnus();
  const playersState = usePlayers();
  const claimsState = useTaskClaims();
  const myPlayer = useMyPlayer();
  const reservationState = useMyReservation();
  const invitesState = useMyInvites();

  const turnus = turnusState.status === 'ready' ? turnusState.data : null;
  const players = useMemo(
    () => (playersState.status === 'ready' ? playersState.data : []),
    [playersState],
  );
  const takenBy = useMemo(
    () =>
      takenInRoundBy(
        players,
        claimsState.status === 'ready' ? claimsState.data : [],
        myPlayer?.id ?? null,
        turnus?.currentDay ?? null,
      ),
    [players, claimsState, myPlayer, turnus],
  );
  const myInvites = invitesState.status === 'ready' ? invitesState.data : [];
  const acceptedInvite =
    myPlayer !== null
      ? (myInvites.find((invite) => invite.responses[myPlayer.id] === 'accepted') ?? null)
      : null;

  return {
    loaded: turnusState.status !== 'loading' && playersState.status !== 'loading',
    turnus,
    settings: turnus !== null ? toTurnusSettings(turnus) : null,
    myPlayer,
    players,
    candidates:
      myPlayer !== null
        ? players.filter((player) => player.status === 'approved' && player.id !== myPlayer.id)
        : [],
    reservation: reservationState.status === 'ready' ? reservationState.data : null,
    acceptedInvite,
    takenBy,
  };
}
