import {
  doc,
  type DocumentReference,
  type Firestore,
  runTransaction,
  serverTimestamp,
  type Transaction,
} from 'firebase/firestore';

import type { DomainError } from '../../domain/errors';
import { nextLibraryVersion } from '../../domain/library';
import { err, ok, type Result } from '../../lib/result';
import { isOnline } from '../../platform/connectivity/isOnline';
import type { RewardFields, TaskFields } from '../catalogAdmin';
import { libraryRewardDoc, libraryRewardsCol, libraryTaskDoc, libraryTasksCol } from '../paths';
import { parseLibraryReward, parseLibraryTask } from '../schemas/catalog';

/**
 * The app owner saves a library item (spec 4): a new one starts at version 1, every edit moves the
 * version on by one, read from the item itself so two edits never land on the same number. That
 * version is what tells a group a newer one is out. Returns the item's id.
 */
async function saveLibraryItem(
  db: Firestore,
  ref: DocumentReference,
  isNew: boolean,
  readVersion: (tx: Transaction) => Promise<number | null>,
  fields: TaskFields | RewardFields,
): Promise<Result<string, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    return await runTransaction(db, async (tx: Transaction) => {
      const current = isNew ? null : await readVersion(tx);
      tx.set(ref, {
        ...fields,
        version: nextLibraryVersion(current),
        updatedAt: serverTimestamp(),
      });
      return ok(ref.id);
    });
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}

export function saveLibraryTask(
  db: Firestore,
  id: string | null,
  fields: TaskFields,
): Promise<Result<string, DomainError>> {
  const ref = id === null ? doc(libraryTasksCol(db)) : libraryTaskDoc(db, id);
  return saveLibraryItem(
    db,
    ref,
    id === null,
    async (tx) => {
      const snap = await tx.get(ref);
      return snap.exists() ? (parseLibraryTask(snap.id, snap.data())?.version ?? null) : null;
    },
    fields,
  );
}

export function saveLibraryReward(
  db: Firestore,
  id: string | null,
  fields: RewardFields,
): Promise<Result<string, DomainError>> {
  const ref = id === null ? doc(libraryRewardsCol(db)) : libraryRewardDoc(db, id);
  return saveLibraryItem(
    db,
    ref,
    id === null,
    async (tx) => {
      const snap = await tx.get(ref);
      return snap.exists() ? (parseLibraryReward(snap.id, snap.data())?.version ?? null) : null;
    },
    fields,
  );
}
