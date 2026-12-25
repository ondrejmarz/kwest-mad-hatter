import { deleteDoc, doc, type Firestore, getDocs, query, where } from 'firebase/firestore';

import { playerNoticesCol, playerRoundResultDoc, playerRoundResultsCol } from './paths';

/**
 * The player is done with a notice in their inbox (spec 7): it is deleted, on every device of the
 * character at once, so the inbox never piles up. A plain write that lands once back online.
 */
export const deleteNotice = (
  db: Firestore,
  t: string,
  playerId: string,
  noticeId: string,
): Promise<void> => deleteDoc(doc(playerNoticesCol(db, t, playerId), noticeId));

/** The player accepted a round's results (spec 6): the account of the round is deleted with it. */
export const deleteRoundResult = (
  db: Firestore,
  t: string,
  playerId: string,
  day: number,
): Promise<void> => deleteDoc(playerRoundResultDoc(db, t, playerId, day));

/**
 * Deletes the player's results of rounds before `day`. Only the last round's are ever shown, so one
 * the player never accepted (a round they sat out) would otherwise stay in the DB for good.
 */
export async function deleteOlderRoundResults(
  db: Firestore,
  t: string,
  playerId: string,
  day: number,
): Promise<void> {
  const older = await getDocs(
    query(playerRoundResultsCol(db, t, playerId), where('day', '<', day)),
  );
  await Promise.all(older.docs.map((snap) => deleteDoc(snap.ref)));
}
