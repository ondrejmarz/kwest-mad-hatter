import { type Firestore, increment, updateDoc } from 'firebase/firestore';

import type { GroupSettings } from '../domain/group';

import { turnusDoc } from './paths';

/**
 * Admin edits of the turnus game parameters (spec 9.4). A plain write (not a transaction) — it
 * queues offline and syncs later; the rules already restrict a turnus update to its admin. Only the
 * tunable knobs are here (the same ones a new group starts with); identity (name/slug), the round
 * counter and the day lock are game state, changed by their own actions, never this form.
 */
export type TurnusSettingsFields = GroupSettings;

export const updateTurnusSettings = (
  db: Firestore,
  t: string,
  fields: TurnusSettingsFields,
  terms?: string,
): Promise<void> =>
  updateDoc(turnusDoc(db, t), {
    ...fields,
    ...(terms === undefined ? {} : { terms, termsVersion: increment(1) }),
  });
