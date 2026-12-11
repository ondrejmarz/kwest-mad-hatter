import type { Firestore } from 'firebase/firestore';

import type { DomainError } from '../domain/errors';
import {
  copyLibraryReward,
  copyLibraryTask,
  type LibraryReward,
  type LibraryTask,
  rewardUpdateFromLibrary,
  taskUpdateFromLibrary,
} from '../domain/library';
import { err, ok, type Result } from '../lib/result';
import { isOnline } from '../platform/connectivity/isOnline';

import { type BatchWrite, commitInBatches } from './batches';
import { rewardDoc, taskDoc } from './paths';

/** A document's fields without its id, which is the path, never a field. */
export const withoutId = <T extends { readonly id: string }>({ id: _id, ...fields }: T) => fields;

/** Writes that put library copies into a group, each under its library id. */
export function libraryCopyWrites(
  db: Firestore,
  t: string,
  tasks: readonly LibraryTask[],
  rewards: readonly LibraryReward[],
): BatchWrite[] {
  return [
    ...tasks.map(
      (source): BatchWrite =>
        (batch) =>
          batch.set(taskDoc(db, t, source.id), withoutId(copyLibraryTask(source))),
    ),
    ...rewards.map(
      (source): BatchWrite =>
        (batch) =>
          batch.set(rewardDoc(db, t, source.id), withoutId(copyLibraryReward(source))),
    ),
  ];
}

const run = async (
  db: Firestore,
  writes: readonly BatchWrite[],
): Promise<Result<void, DomainError>> => {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    await commitInBatches(db, writes);
    return ok(undefined);
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
};

/**
 * "Přidat z knihovny" (spec 4): an organizer copies picked library items into the group. The
 * picker never offers what the group already has, so nothing is overwritten.
 */
export const addFromLibrary = (
  db: Firestore,
  t: string,
  tasks: readonly LibraryTask[],
  rewards: readonly LibraryReward[],
): Promise<Result<void, DomainError>> => run(db, libraryCopyWrites(db, t, tasks, rewards));

/** One copy in the group and the library version it takes. */
export interface UpdateChoice<Source> {
  readonly itemId: string;
  readonly source: Source;
}

/**
 * "Aktualizace z knihovny" (spec 4): the organizer takes the library's version of the chosen
 * copies. Content and version come from the library; whether an item is on and who has done a task
 * stay the group's.
 */
export const applyLibraryUpdates = (
  db: Firestore,
  t: string,
  tasks: readonly UpdateChoice<LibraryTask>[],
  rewards: readonly UpdateChoice<LibraryReward>[],
): Promise<Result<void, DomainError>> =>
  run(db, [
    ...tasks.map(
      ({ itemId, source }): BatchWrite =>
        (batch) =>
          batch.update(taskDoc(db, t, itemId), { ...taskUpdateFromLibrary(source) }),
    ),
    ...rewards.map(
      ({ itemId, source }): BatchWrite =>
        (batch) =>
          batch.update(rewardDoc(db, t, itemId), { ...rewardUpdateFromLibrary(source) }),
    ),
  ]);
