import { readFileSync } from 'node:fs';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  type Firestore,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

/**
 * The library and founding a group from it (spec 4), written as an attacker like access.test.ts:
 * only the app owner keeps the library, every edit moves its version on by one, and a group being
 * founded takes the owner's copies but nobody joins it until its plan is cleared.
 */
const T = 'demo';
const NEW = 'letni-tabor';
const HOUR = 60 * 60 * 1000;
let env: RulesTestEnvironment;

const authed = (uid: string): Firestore =>
  env.authenticatedContext(uid).firestore() as unknown as Firestore;

const libraryTask = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  name: { cs: 'Úkol', en: '', de: '' },
  description: { cs: '', en: '', de: '' },
  categories: [],
  difficulty: 2,
  minPlayers: 1,
  maxPlayers: 1,
  coinReward: 120,
  manualCoins: false,
  active: true,
  version: 1,
  updatedAt: serverTimestamp(),
  ...overrides,
});

const copy = (sourceId: string): Record<string, unknown> => ({
  name: { cs: 'Úkol', en: '', de: '' },
  description: { cs: '', en: '', de: '' },
  categories: [],
  difficulty: 2,
  minPlayers: 1,
  maxPlayers: 1,
  coinReward: 120,
  manualCoins: false,
  active: true,
  usedByPlayerIds: [],
  origin: 'library',
  sourceId,
  sourceVersion: 1,
  modified: false,
});

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-tabor',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'owners/boss'), {});
    await setDoc(doc(db, 'catalogTasks/lt1'), { ...libraryTask(), updatedAt: Timestamp.now() });
    const { version: _none, ...unversioned } = libraryTask();
    await setDoc(doc(db, 'catalogTasks/old'), { ...unversioned, updatedAt: Timestamp.now() });
    // A running group with an organizer, and one the owner is still founding.
    await setDoc(doc(db, `turnuses/${T}`), {
      name: 'Demo',
      slug: T,
      archived: false,
      currentDay: 1,
      dayLocked: false,
    });
    await setDoc(doc(db, `turnuses/${T}/private/config`), { playerCode: 'PLAY01' });
    await setDoc(doc(db, `turnuses/${T}/members/admin`), { role: 'admin', epoch: 0 });
    await setDoc(doc(db, `turnuses/${T}/roles/admin`), { role: 'admin', epoch: 0 });
    await setDoc(doc(db, `turnuses/${T}/tasks/t1`), copy('lt1'));
    await setDoc(doc(db, `turnuses/${T}/rewards/r1`), { name: { cs: 'R', en: '', de: '' } });
    await setDoc(doc(db, `turnuses/${T}/taskClaims/1_t1`), { playerId: 'p1', taskId: 't1' });
    await setDoc(doc(db, `turnuses/${NEW}`), {
      name: 'Letní tábor',
      slug: NEW,
      archived: true,
      currentDay: 1,
      dayLocked: false,
      memberEpoch: 0,
      setup: { copyFrom: null, taskIds: ['lt1'], rewardIds: [] },
    });
    await setDoc(doc(db, `turnuses/${NEW}/private/config`), { playerCode: 'LETO26' });
  });
});

describe('the library', () => {
  it('is read by anyone signed in, and by nobody else', async () => {
    await assertSucceeds(getDocs(collection(authed('alice'), 'catalogTasks')));
    await assertSucceeds(getDoc(doc(authed('admin'), 'catalogRewards/x')));
    await assertFails(
      getDocs(
        collection(
          env.unauthenticatedContext().firestore() as unknown as Firestore,
          'catalogTasks',
        ),
      ),
    );
  });

  it('is written by the app owner only, never by an organizer', async () => {
    await assertFails(setDoc(doc(authed('admin'), 'catalogTasks/new'), libraryTask()));
    await assertFails(setDoc(doc(authed('alice'), 'catalogRewards/new'), libraryTask()));
    await assertSucceeds(setDoc(doc(authed('boss'), 'catalogTasks/new'), libraryTask()));
    await assertSucceeds(setDoc(doc(authed('boss'), 'catalogRewards/new'), libraryTask()));
  });

  it('starts a new item at version 1, stamped by the server', async () => {
    const owner = authed('boss');
    await assertFails(setDoc(doc(owner, 'catalogTasks/a'), libraryTask({ version: 2 })));
    await assertFails(setDoc(doc(owner, 'catalogTasks/a'), libraryTask({ version: '1' })));
    await assertFails(
      setDoc(doc(owner, 'catalogTasks/a'), libraryTask({ updatedAt: Timestamp.now() })),
    );
    const { updatedAt: _dropped, ...unstamped } = libraryTask();
    await assertFails(setDoc(doc(owner, 'catalogTasks/a'), unstamped));
  });

  it('moves the version on by exactly one with every edit', async () => {
    const owner = authed('boss');
    const edit = (version: unknown) =>
      updateDoc(doc(owner, 'catalogTasks/lt1'), {
        difficulty: 3,
        version,
        updatedAt: serverTimestamp(),
      });
    await assertFails(edit(1));
    await assertFails(edit(3));
    await assertSucceeds(edit(2));
    await assertFails(updateDoc(doc(owner, 'catalogTasks/lt1'), { difficulty: 4 }));
    // An item from before versions counts as version 1.
    await assertSucceeds(
      updateDoc(doc(owner, 'catalogTasks/old'), { version: 2, updatedAt: serverTimestamp() }),
    );
  });

  it('is deleted for good by the app owner only', async () => {
    await assertFails(deleteDoc(doc(authed('admin'), 'catalogTasks/lt1')));
    await assertFails(deleteDoc(doc(authed('alice'), 'catalogRewards/x')));
    await assertSucceeds(deleteDoc(doc(authed('boss'), 'catalogTasks/lt1')));
    await assertSucceeds(deleteDoc(doc(authed('boss'), 'catalogRewards/x')));
  });
});

describe('founding a group', () => {
  it('lets the owner fill only a group still being founded', async () => {
    const owner = authed('boss');
    await assertSucceeds(setDoc(doc(owner, `turnuses/${NEW}/tasks/lt1`), copy('lt1')));
    await assertSucceeds(setDoc(doc(owner, `turnuses/${NEW}/rewards/r1`), { name: 'R' }));
    await assertFails(setDoc(doc(owner, `turnuses/${T}/tasks/lt2`), copy('lt2')));
    await assertFails(updateDoc(doc(owner, `turnuses/${T}/rewards/r1`), { price: 1 }));
    // The organizer of another group has no say in it.
    await assertFails(setDoc(doc(authed('admin'), `turnuses/${NEW}/tasks/x`), copy('lt1')));
  });

  it('lets the owner read the tasks and rewards of a group to copy, nothing more', async () => {
    const owner = authed('boss');
    await assertSucceeds(getDocs(collection(owner, `turnuses/${T}/tasks`)));
    await assertSucceeds(getDocs(collection(owner, `turnuses/${T}/rewards`)));
    await assertFails(getDocs(collection(owner, `turnuses/${T}/taskClaims`)));
    await assertFails(getDocs(collection(authed('alice'), `turnuses/${T}/tasks`)));
  });

  it('keeps everyone out while it is being founded', async () => {
    const db = authed('bara');
    await setDoc(doc(db, `turnuses/${NEW}/joinAttempts/bara`), { code: 'LETO26' });
    const join = () => {
      const batch = writeBatch(db);
      batch.set(doc(db, `turnuses/${NEW}/members/bara`), { role: 'player', epoch: 0 });
      batch.set(doc(db, `turnuses/${NEW}/roles/bara`), { role: 'player', epoch: 0 });
      return batch.commit();
    };
    await assertFails(join());
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), `turnuses/${NEW}`), { setup: null });
    });
    await assertSucceeds(join());
  });

  it('is finished by clearing the plan with the first invite, never by setting another', async () => {
    const owner = authed('boss');
    const group = doc(owner, `turnuses/${NEW}`);
    await assertFails(updateDoc(group, { archived: false }));
    await assertFails(
      updateDoc(group, { setup: { copyFrom: null, taskIds: ['x'], rewardIds: [] } }),
    );
    const batch = writeBatch(owner);
    batch.update(group, { setup: null });
    batch.set(doc(owner, `turnuses/${NEW}/organizerInvites/K7M2P9QX`), {
      createdAt: serverTimestamp(),
      expiresAt: Timestamp.fromMillis(Date.now() + HOUR),
      createdBy: 'boss',
    });
    await assertSucceeds(batch.commit());
    await assertFails(updateDoc(group, { setup: { copyFrom: null, taskIds: [], rewardIds: [] } }));
    await assertSucceeds(updateDoc(group, { archived: false }));
  });

  it('never lets an organizer touch a plan', async () => {
    await assertFails(
      updateDoc(doc(authed('admin'), `turnuses/${T}`), {
        setup: { copyFrom: null, taskIds: [], rewardIds: [] },
      }),
    );
    await assertSucceeds(updateDoc(doc(authed('admin'), `turnuses/${T}`), { currentDay: 2 }));
  });

  it('may be thrown away while unfinished, a running group never', async () => {
    await assertFails(deleteDoc(doc(authed('alice'), `turnuses/${NEW}`)));
    await assertFails(deleteDoc(doc(authed('boss'), `turnuses/${T}`)));
    await assertSucceeds(deleteDoc(doc(authed('boss'), `turnuses/${NEW}/private/config`)));
    await assertSucceeds(deleteDoc(doc(authed('boss'), `turnuses/${NEW}`)));
  });
});
