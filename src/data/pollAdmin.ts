import {
  doc,
  type Firestore,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

import type { PollDraft } from '../domain/poll';

import { pollBallotsCol, pollDoc, pollsCol, pollVoterDoc } from './paths';

/**
 * Admin poll edits. Plain writes like the catalog's, already checked by the domain's
 * `validatePollDraft`; the rules let only admins write a poll. The deadline the organizer picks is
 * a moment of their choosing, so it is stored as given; the rules compare it with the server clock.
 */
const draftFields = (draft: PollDraft) => ({
  title: draft.title,
  description: draft.description,
  options: [...draft.options],
  multiple: draft.multiple,
  anonymous: draft.anonymous,
  deadline: draft.deadline === null ? null : Timestamp.fromMillis(draft.deadline),
});

export const createPoll = (db: Firestore, t: string, draft: PollDraft): Promise<void> =>
  setDoc(doc(pollsCol(db, t)), {
    ...draftFields(draft),
    closedAt: null,
    createdAt: serverTimestamp(),
  });

export const updatePoll = (
  db: Firestore,
  t: string,
  pollId: string,
  draft: PollDraft,
): Promise<void> => updateDoc(pollDoc(db, t, pollId), draftFields(draft));

/** Ends the vote now, before its deadline or without one. */
export const closePoll = (db: Firestore, t: string, pollId: string): Promise<void> =>
  updateDoc(pollDoc(db, t, pollId), { closedAt: serverTimestamp() });

/**
 * Deletes a poll with its votes. The ballots are listed (admins may read them); the voters' markers
 * are keyed by player, so they go by the ids of every character without being read, which keeps an
 * anonymous poll's markers unreadable even to the organizer.
 */
export async function deletePoll(
  db: Firestore,
  t: string,
  pollId: string,
  playerIds: readonly string[],
): Promise<void> {
  const ballots = await getDocs(pollBallotsCol(db, t, pollId));
  const batch = writeBatch(db);
  for (const ballot of ballots.docs) batch.delete(ballot.ref);
  for (const playerId of playerIds) batch.delete(pollVoterDoc(db, t, pollId, playerId));
  batch.delete(pollDoc(db, t, pollId));
  await batch.commit();
}
