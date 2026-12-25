import { deleteDoc, type Firestore, getDocs, query, where } from 'firebase/firestore';

import type { DomainError } from '../domain/errors';
import { err, ok, type Result } from '../lib/result';
import { isOnline } from '../platform/connectivity/isOnline';

import { type BatchWrite, commitInBatches } from './batches';
import {
  libraryRewardDoc,
  libraryTaskDoc,
  playerAuthDoc,
  playerDoc,
  playerLedgerCol,
  playerNoticesCol,
  playerRoundResultsCol,
  proposalsCol,
  rewardDoc,
  taskDoc,
} from './paths';

/**
 * An organizer deletes a task from the group (spec 9.4), never from the library: a copy taken from
 * there can be added again. Whoever holds it this round still finishes it, and its reservations for
 * the next round lapse at the evaluation. A plain write, so it lands once the device is back online.
 */
export const deleteGroupTask = (db: Firestore, t: string, taskId: string): Promise<void> =>
  deleteDoc(taskDoc(db, t, taskId));

/** An organizer deletes a reward from the group; the bids on it come to nothing at the evaluation. */
export const deleteGroupReward = (db: Firestore, t: string, rewardId: string): Promise<void> =>
  deleteDoc(rewardDoc(db, t, rewardId));

/**
 * An organizer deletes a character no device holds (spec 9.4): the player and its PIN, everything
 * that hangs under it (coin history, round results, notices) and its waiting proposals. Firestore
 * never deletes what hangs under a doc, so each goes by name, and the character last, so a delete
 * cut off halfway can simply run again. What it still has in the running round (a reservation, a
 * bid, a place in someone's pair) waits for the evaluation, which skips it and clears it with the
 * rest. Needs the network, since it reads those lists first.
 */
export async function deletePlayer(
  db: Firestore,
  t: string,
  playerId: string,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  const lists = await Promise.all([
    getDocs(playerLedgerCol(db, t, playerId)),
    getDocs(playerRoundResultsCol(db, t, playerId)),
    getDocs(playerNoticesCol(db, t, playerId)),
    getDocs(query(proposalsCol(db, t), where('playerId', '==', playerId))),
  ]);
  const writes: BatchWrite[] = lists
    .flatMap((list) => list.docs)
    .map((snapshot) => (batch) => batch.delete(snapshot.ref));
  writes.push(
    (batch) => batch.delete(playerAuthDoc(db, t, playerId)),
    (batch) => batch.delete(playerDoc(db, t, playerId)),
  );
  await commitInBatches(db, writes);
  return ok(undefined);
}

/**
 * The app owner deletes a task from the library for good (spec 4). Groups keep their copies, which
 * from then on simply get no updates. Online only: there is no undo.
 */
export async function deleteLibraryTask(
  db: Firestore,
  id: string,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  await deleteDoc(libraryTaskDoc(db, id));
  return ok(undefined);
}

/** The app owner deletes a reward from the library for good; groups keep their copies. */
export async function deleteLibraryReward(
  db: Firestore,
  id: string,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  await deleteDoc(libraryRewardDoc(db, id));
  return ok(undefined);
}
