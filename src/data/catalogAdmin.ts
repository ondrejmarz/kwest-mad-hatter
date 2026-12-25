import { doc, type Firestore, setDoc, updateDoc } from 'firebase/firestore';

import type { ItemSource, LocalizedText, ProposedBy, RewardForm } from '../domain/types';

import { rewardDoc, rewardsCol, taskDoc, tasksCol } from './paths';

/**
 * Admin single-item catalog edits from the task and reward screens (spec 9.4). Plain writes,
 * not transactions, so they queue offline and sync later; rules restrict `tasks`/`rewards`
 * writes to admins. Coins arrive already resolved from the editor: `manualCoins` marks an
 * override so a later TSV re-import will not recompute them (spec 5). Reward target counts
 * are always derived from the form, matching the importer. The same fields describe a library
 * item (spec 4), which the owner edits with the same forms.
 */
export interface TaskFields {
  readonly name: LocalizedText;
  readonly description: LocalizedText;
  readonly categories: readonly LocalizedText[];
  readonly difficulty: number;
  readonly minPlayers: number;
  readonly maxPlayers: number;
  readonly coinReward: number;
  readonly manualCoins: boolean;
  readonly active: boolean;
}

/** An item made in the group is its own, tied to nothing in the library. */
export const OWN_ITEM: ItemSource = {
  origin: 'group',
  sourceId: null,
  sourceVersion: null,
  modified: false,
};

/**
 * Who thought an item up gets the credit (spec 5): the organizer's own character when they make
 * one, null when they play none.
 */
export const createTask = (
  db: Firestore,
  t: string,
  fields: TaskFields,
  author: ProposedBy | null,
): Promise<void> =>
  setDoc(doc(tasksCol(db, t)), {
    ...fields,
    usedByPlayerIds: [],
    ...OWN_ITEM,
    proposedBy: author,
  });

/** `modified` marks a copy from the library the group has now changed (`editMarksModified`). */
export const updateTask = (
  db: Firestore,
  t: string,
  taskId: string,
  fields: TaskFields,
  modified: boolean,
): Promise<void> => updateDoc(taskDoc(db, t, taskId), { ...fields, modified });

export interface RewardFields {
  readonly name: LocalizedText;
  readonly description: LocalizedText;
  readonly categories: readonly LocalizedText[];
  readonly price: number;
  readonly form: RewardForm;
  /** Target range for `punish_someone` (0/0 for other forms) — how many players it hits (spec 8). */
  readonly minTargets: number;
  readonly maxTargets: number;
  readonly exclusivePerDay: boolean;
  readonly active: boolean;
}

export const createReward = (
  db: Firestore,
  t: string,
  fields: RewardFields,
  author: ProposedBy | null,
): Promise<void> => setDoc(doc(rewardsCol(db, t)), { ...fields, ...OWN_ITEM, proposedBy: author });

export const updateReward = (
  db: Firestore,
  t: string,
  rewardId: string,
  fields: RewardFields,
  modified: boolean,
): Promise<void> => updateDoc(rewardDoc(db, t, rewardId), { ...fields, modified });
