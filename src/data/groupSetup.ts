import {
  type DocumentData,
  type Firestore,
  getDoc,
  getDocs,
  type Query,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';

import type { DomainError } from '../domain/errors';
import { copyGroupTask, missingItems } from '../domain/library';
import { INVITE_CODE_LENGTH, inviteExpiresAt, type OrganizerInvite } from '../domain/organizers';
import { err, ok, type Result } from '../lib/result';
import { isOnline } from '../platform/connectivity/isOnline';
import { randomCode } from '../platform/random/randomCode';

import { type BatchWrite, commitInBatches } from './batches';
import { libraryCopyWrites, withoutId } from './libraryCopy';
import {
  configDoc,
  libraryRewardsCol,
  libraryTasksCol,
  organizerInviteDoc,
  organizerInvitesCol,
  rewardDoc,
  rewardsCol,
  taskDoc,
  tasksCol,
  turnusDoc,
} from './paths';
import { parseLibraryReward, parseLibraryTask, parseReward, parseTaskDoc } from './schemas/catalog';
import { parseTurnus } from './schemas/turnus';

/**
 * Filling a group the owner is founding (spec 4). The group doc holds the plan (`setup`) until
 * `finishGroup` clears it, so a founding cut off halfway (the app closed, the signal gone) is picked
 * up again: everything planned that the group does not hold yet is copied, in batches of at most
 * 500 writes. Copies keep their source's id, so a second run never makes a duplicate.
 */

/** Parses every document of a collection, skipping a bad one. */
const parseAll = async <T>(
  query: Query,
  parse: (id: string, data: DocumentData) => T | null,
): Promise<T[]> => {
  const snap = await getDocs(query);
  return snap.docs.flatMap((docSnap) => {
    const item = parse(docSnap.id, docSnap.data());
    return item === null ? [] : [item];
  });
};

const idsOf = async (query: Query): Promise<Set<string>> =>
  new Set((await getDocs(query)).docs.map((docSnap) => docSnap.id));

/** What filling the group copied this time. */
export interface FillResult {
  readonly tasks: number;
  readonly rewards: number;
}

/**
 * Copies into the group whatever its plan names and it does not hold yet: the picked library items,
 * or every task and reward of the group it copies, inactive ones too, their tie to the library
 * kept. A group whose founding is done has nothing left to fill.
 */
export async function fillGroup(
  db: Firestore,
  slug: string,
): Promise<Result<FillResult, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    const turnusSnap = await getDoc(turnusDoc(db, slug));
    const setup = turnusSnap.exists() ? parseTurnus(slug, turnusSnap.data())?.setup : null;
    if (setup === null || setup === undefined) return ok({ tasks: 0, rewards: 0 });
    const [haveTasks, haveRewards] = await Promise.all([
      idsOf(tasksCol(db, slug)),
      idsOf(rewardsCol(db, slug)),
    ]);

    let writes: BatchWrite[];
    let counts: FillResult;
    if (setup.copyFrom !== null) {
      const [tasks, rewards] = await Promise.all([
        parseAll(tasksCol(db, setup.copyFrom), parseTaskDoc),
        parseAll(rewardsCol(db, setup.copyFrom), parseReward),
      ]);
      const newTasks = missingItems(tasks, haveTasks);
      const newRewards = missingItems(rewards, haveRewards);
      writes = [
        ...newTasks.map(
          (task): BatchWrite =>
            (batch) =>
              batch.set(taskDoc(db, slug, task.id), withoutId(copyGroupTask(task))),
        ),
        ...newRewards.map(
          (reward): BatchWrite =>
            (batch) =>
              batch.set(rewardDoc(db, slug, reward.id), withoutId(reward)),
        ),
      ];
      counts = { tasks: newTasks.length, rewards: newRewards.length };
    } else {
      const taskIds = new Set(setup.taskIds);
      const rewardIds = new Set(setup.rewardIds);
      const [tasks, rewards] = await Promise.all([
        parseAll(libraryTasksCol(db), parseLibraryTask),
        parseAll(libraryRewardsCol(db), parseLibraryReward),
      ]);
      const newTasks = missingItems(
        tasks.filter((task) => taskIds.has(task.id)),
        haveTasks,
      );
      const newRewards = missingItems(
        rewards.filter((reward) => rewardIds.has(reward.id)),
        haveRewards,
      );
      writes = libraryCopyWrites(db, slug, newTasks, newRewards);
      counts = { tasks: newTasks.length, rewards: newRewards.length };
    }
    await commitInBatches(db, writes);
    return ok(counts);
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}

/**
 * The last write of founding: the plan goes, which lets people join, and the first organizer invite
 * comes in the same commit. The group stays hidden until the owner opens it.
 */
export async function finishGroup(
  db: Firestore,
  uid: string,
  slug: string,
): Promise<Result<OrganizerInvite, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  const now = Date.now();
  const invite: OrganizerInvite = {
    code: randomCode(INVITE_CODE_LENGTH),
    createdAt: now,
    expiresAt: inviteExpiresAt(now),
    createdBy: uid,
  };
  try {
    const batch = writeBatch(db);
    batch.update(turnusDoc(db, slug), { setup: null });
    batch.set(organizerInviteDoc(db, slug, invite.code), {
      createdAt: serverTimestamp(),
      expiresAt: Timestamp.fromMillis(invite.expiresAt),
      createdBy: uid,
    });
    await batch.commit();
    return ok(invite);
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}

/**
 * Throws away a group whose founding never finished (spec 4). Nobody can have joined it: the rules
 * keep everyone out while it has a plan, and allow deleting it only then. Its items go first, the
 * group doc with its code last.
 */
export async function deleteUnfinishedGroup(
  db: Firestore,
  slug: string,
): Promise<Result<void, DomainError>> {
  if (!isOnline()) return err({ code: 'REQUIRES_ONLINE' });
  try {
    const [tasks, rewards, invites] = await Promise.all([
      getDocs(tasksCol(db, slug)),
      getDocs(rewardsCol(db, slug)),
      getDocs(organizerInvitesCol(db, slug)),
    ]);
    await commitInBatches(
      db,
      [...tasks.docs, ...rewards.docs, ...invites.docs].map(
        (docSnap): BatchWrite =>
          (batch) =>
            batch.delete(docSnap.ref),
      ),
    );
    const batch = writeBatch(db);
    batch.delete(configDoc(db, slug));
    batch.delete(turnusDoc(db, slug));
    await batch.commit();
    return ok(undefined);
  } catch {
    return err({ code: 'REQUIRES_ONLINE' });
  }
}
