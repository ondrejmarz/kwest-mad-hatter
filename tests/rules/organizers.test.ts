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
  deleteField,
  doc,
  type Firestore,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

/**
 * The app owner and organizer invites (spec 2), written as an attacker like access.test.ts: the
 * owner founds and archives groups and manages their organizers but reads nothing secret; an
 * invite makes exactly one organizer and only in the commit that uses it up.
 */
const T = 'demo';
const INVITE = 'K7M2P9QX';
const HOUR = 60 * 60 * 1000;
let env: RulesTestEnvironment;

const authed = (uid: string): Firestore =>
  env.authenticatedContext(uid).firestore() as unknown as Firestore;
const path = (suffix: string): string => `turnuses/${T}/${suffix}`;

const inviteData = (uid: string, expiresInMs = 24 * HOUR): Record<string, unknown> => ({
  createdAt: serverTimestamp(),
  expiresAt: Timestamp.fromMillis(Date.now() + expiresInMs),
  createdBy: uid,
});

const newGroup = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  name: 'Letní tábor',
  slug: 'letni-tabor',
  archived: true,
  currentDay: 1,
  dayLocked: false,
  memberEpoch: 0,
  startingCoins: 100,
  failPenalty: 50,
  noPickPenalty: 30,
  allowNegativeBalance: true,
  maxActiveRewardsPerPlayer: 1,
  maxActivePunishesPerPlayer: 1,
  publicProfiles: false,
  allowTaskSwitch: true,
  proposalReward: 0,
  nextDayCategories: [],
  currentDayCategories: [],
  setup: { copyFrom: null, taskIds: [], rewardIds: [] },
  ...overrides,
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
    const put = (suffix: string, data: Record<string, unknown>): Promise<void> =>
      setDoc(doc(db, path(suffix)), data);

    await setDoc(doc(db, 'owners/boss'), {});
    await setDoc(doc(db, `turnuses/${T}`), {
      name: 'Demo',
      slug: 'demo',
      archived: false,
      currentDay: 1,
      dayLocked: false,
      publicProfiles: true,
    });
    await put('private/config', { playerCode: 'PLAY01', adminCode: 'ADMIN1' });
    for (const [uid, role] of [
      ['admin', 'admin'],
      ['admin2', 'admin'],
      ['alice', 'player'],
    ] as const) {
      await put(`members/${uid}`, { role, epoch: 0, joinedAt: serverTimestamp() });
      await put(`roles/${uid}`, { role, epoch: 0 });
    }
    await put('players/p1', {
      name: 'Alice',
      coins: 100,
      status: 'approved',
      ownerUids: ['alice'],
      needsPick: false,
      activeTask: null,
    });
    await put('ownerIndex/alice', { playerId: 'p1' });
    await put('players/p1/private/auth', { recoveryPin: '1234' });
    await put('players/p1/ledger/e1', { kind: 'adjust', day: 1, delta: 10, note: 'x', seq: 0 });
    await put('players/p1/roundResults/1', { day: 1 });
    await put('players/p1/notices/n1', { kind: 'partnerLeft' });
    await put('reservations/p1', { day: 2, taskId: 't1', invitees: [], responses: {} });
    await put('rewardBids/p1_r1', { playerId: 'p1', rewardId: 'r1', day: 1, amount: 20 });
    await put('tasks/t1', { name: 'T', active: true, coinReward: 100, maxPlayers: 1 });
    await put('taskClaims/1_t1', { playerId: 'p1', taskId: 't1' });
    await put('polls/q1', { title: 'Q', options: ['a', 'b'], multiple: false, anonymous: true });
    await put(`organizerInvites/${INVITE}`, {
      createdAt: Timestamp.now(),
      expiresAt: Timestamp.fromMillis(Date.now() + HOUR),
      createdBy: 'admin',
    });
  });
});

/** A device enters a code, then writes its membership, as joinTurnus does. */
const join = async (
  uid: string,
  code: string,
  role: 'player' | 'admin',
  { useUpInvite = role === 'admin' } = {},
): Promise<void> => {
  const db = authed(uid);
  await setDoc(doc(db, path(`joinAttempts/${uid}`)), { code });
  const batch = writeBatch(db);
  batch.set(doc(db, path(`members/${uid}`)), { role, epoch: 0, joinedAt: serverTimestamp() });
  batch.set(doc(db, path(`roles/${uid}`)), { role, epoch: 0 });
  if (useUpInvite) batch.delete(doc(db, path(`organizerInvites/${code}`)));
  await batch.commit();
};

/** An organizer or the owner demotes `target`, as removeOrganizer does. */
const demote = (uid: string, target: string): Promise<void> => {
  const db = authed(uid);
  const batch = writeBatch(db);
  batch.update(doc(db, path(`members/${target}`)), { role: 'player' });
  batch.update(doc(db, path(`roles/${target}`)), { role: 'player' });
  return batch.commit();
};

describe('the app owner', () => {
  it('reads only their own owner doc, and no client writes one', async () => {
    await assertSucceeds(getDoc(doc(authed('boss'), 'owners/boss')));
    await assertFails(getDoc(doc(authed('alice'), 'owners/boss')));
    await assertFails(setDoc(doc(authed('alice'), 'owners/alice'), {}));
    await assertFails(setDoc(doc(authed('boss'), 'owners/boss'), { since: 1 }));
  });

  it('founds a group with its code in one commit, and nobody else does', async () => {
    const found = (uid: string) => {
      const db = authed(uid);
      const batch = writeBatch(db);
      batch.set(doc(db, 'turnuses/letni-tabor'), newGroup());
      batch.set(doc(db, 'turnuses/letni-tabor/private/config'), { playerCode: 'LETO26' });
      return batch.commit();
    };
    await assertFails(found('admin'));
    await assertFails(found('alice'));
    await assertFails(found('stranger'));
    await assertSucceeds(found('boss'));
  });

  it('founds a group only hidden, at its first round, with the right fields', async () => {
    const found = (id: string, data: Record<string, unknown>) =>
      setDoc(doc(authed('boss'), `turnuses/${id}`), data);
    await assertFails(found('letni-tabor', newGroup({ archived: false })));
    await assertFails(found('letni-tabor', newGroup({ currentDay: 3 })));
    await assertFails(found('letni-tabor', newGroup({ memberEpoch: 1 })));
    await assertFails(found('letni-tabor', newGroup({ dayLocked: true })));
    await assertFails(found('letni-tabor', newGroup({ slug: 'jinak' })));
    await assertFails(found('letni-tabor', newGroup({ name: '' })));
    await assertFails(found('letni-tabor', newGroup({ startingCoins: -10 })));
    await assertFails(found('letni-tabor', newGroup({ nextDayCategories: ['c'] })));
    await assertFails(found('letni-tabor', newGroup({ adminCode: 'X' })));
    // It always carries its plan (spec 4), never one that copies the group itself.
    await assertFails(found('letni-tabor', newGroup({ setup: null })));
    await assertFails(
      found(
        'letni-tabor',
        newGroup({ setup: { copyFrom: 'letni-tabor', taskIds: [], rewardIds: [] } }),
      ),
    );
    await assertFails(
      found('letni-tabor', newGroup({ setup: { copyFrom: null, taskIds: [], extra: 1 } })),
    );
    const { publicProfiles: _dropped, ...missing } = newGroup();
    await assertFails(found('letni-tabor', missing));
    await assertFails(found('Letni_Tabor', newGroup({ slug: 'Letni_Tabor' })));
    await assertSucceeds(found('letni-tabor', newGroup()));
  });

  it('never overwrites a group that exists', async () => {
    await assertFails(setDoc(doc(authed('boss'), `turnuses/${T}`), newGroup({ slug: T })));
  });

  it('only opens, archives or renames a group, while its organizers run it', async () => {
    const owner = authed('boss');
    await assertSucceeds(updateDoc(doc(owner, `turnuses/${T}`), { archived: true }));
    await assertSucceeds(updateDoc(doc(owner, `turnuses/${T}`), { name: 'Tábor' }));
    await assertFails(updateDoc(doc(owner, `turnuses/${T}`), { name: '' }));
    await assertFails(updateDoc(doc(owner, `turnuses/${T}`), { currentDay: 5 }));
    await assertFails(updateDoc(doc(owner, `turnuses/${T}`), { archived: false, dayLocked: true }));
    await assertFails(updateDoc(doc(authed('alice'), `turnuses/${T}`), { archived: true }));
    await assertSucceeds(updateDoc(doc(authed('admin'), `turnuses/${T}`), { currentDay: 2 }));
  });

  it('switches the admin code off, after which it no longer makes an organizer', async () => {
    const off = (uid: string) =>
      setDoc(
        doc(authed(uid), path('private/config')),
        { adminCode: deleteField() },
        { merge: true },
      );
    await assertFails(off('alice'));
    await assertSucceeds(join('newbie', 'ADMIN1', 'admin', { useUpInvite: false }));
    await assertSucceeds(off('boss'));
    await assertFails(
      setDoc(doc(authed('newbie2'), path('joinAttempts/newbie2')), { code: 'ADMIN1' }),
    );
    // The player code still works.
    await assertSucceeds(join('newbie2', 'PLAY01', 'player'));
  });
});

describe('organizer invites', () => {
  it('are made by organizers and the owner, not by players or strangers', async () => {
    const make = (uid: string, code = 'AB23CD45') =>
      setDoc(doc(authed(uid), path(`organizerInvites/${code}`)), inviteData(uid));
    await assertFails(make('alice'));
    await assertFails(make('stranger'));
    await assertSucceeds(make('admin'));
    await assertSucceeds(make('boss', 'ZZ23CD45'));
  });

  it('must look like an invite: the code, a day to live, the maker and a server stamp', async () => {
    const make = (code: string, data: Record<string, unknown>) =>
      setDoc(doc(authed('admin'), path(`organizerInvites/${code}`)), data);
    await assertFails(make('SHORT', inviteData('admin')));
    await assertFails(make('ABCDEFGO', inviteData('admin')));
    await assertFails(make('AB23CD45', inviteData('admin', 3 * 24 * HOUR)));
    await assertFails(make('AB23CD45', inviteData('admin', -HOUR)));
    await assertFails(make('AB23CD45', inviteData('admin2')));
    await assertFails(make('AB23CD45', { ...inviteData('admin'), createdAt: Timestamp.now() }));
    await assertFails(make('AB23CD45', { ...inviteData('admin'), role: 'owner' }));
    await assertSucceeds(make('AB23CD45', inviteData('admin')));
  });

  it('can never be rewritten, to stretch its life', async () => {
    await assertFails(
      updateDoc(doc(authed('admin'), path(`organizerInvites/${INVITE}`)), {
        expiresAt: Timestamp.fromMillis(Date.now() + 20 * HOUR),
      }),
    );
  });

  it('are read by organizers and the owner only', async () => {
    await assertSucceeds(getDocs(collection(authed('admin'), path('organizerInvites'))));
    await assertSucceeds(getDocs(collection(authed('boss'), path('organizerInvites'))));
    await assertFails(getDocs(collection(authed('alice'), path('organizerInvites'))));
    await assertFails(getDoc(doc(authed('stranger'), path(`organizerInvites/${INVITE}`))));
  });

  it('make a newcomer an organizer exactly once', async () => {
    await assertSucceeds(join('newbie', INVITE, 'admin'));
    await assertFails(
      setDoc(doc(authed('newbie2'), path('joinAttempts/newbie2')), { code: INVITE }),
    );
  });

  it('promote a player already in the group', async () => {
    await assertSucceeds(join('alice', INVITE, 'admin'));
  });

  it('do not pass unless the same commit uses them up', async () => {
    await assertFails(join('newbie', INVITE, 'admin', { useUpInvite: false }));
  });

  it('do not make a player, nor let a player throw one away', async () => {
    await assertFails(join('newbie', INVITE, 'player', { useUpInvite: false }));
    await assertFails(deleteDoc(doc(authed('alice'), path(`organizerInvites/${INVITE}`))));
  });

  it('expire after their day', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, path(`organizerInvites/${INVITE}`)), {
        createdAt: Timestamp.fromMillis(Date.now() - 25 * HOUR),
        expiresAt: Timestamp.fromMillis(Date.now() - HOUR),
        createdBy: 'admin',
      });
      // As if the code had been entered while it still lived.
      await setDoc(doc(db, path('joinAttempts/newbie')), { code: INVITE });
    });
    await assertFails(
      setDoc(doc(authed('newbie2'), path('joinAttempts/newbie2')), { code: INVITE }),
    );
    const db = authed('newbie');
    const batch = writeBatch(db);
    batch.set(doc(db, path('members/newbie')), { role: 'admin', epoch: 0 });
    batch.set(doc(db, path('roles/newbie')), { role: 'admin', epoch: 0 });
    batch.delete(doc(db, path(`organizerInvites/${INVITE}`)));
    await assertFails(batch.commit());
  });

  it('are cancelled by organizers and the owner', async () => {
    await assertSucceeds(deleteDoc(doc(authed('boss'), path(`organizerInvites/${INVITE}`))));
  });
});

describe('the list of organizers', () => {
  it('is read by organizers and the owner, not by players or strangers', async () => {
    const organizers = (uid: string) =>
      getDocs(query(collection(authed(uid), path('members')), where('role', '==', 'admin')));
    await assertSucceeds(organizers('admin'));
    await assertSucceeds(organizers('boss'));
    await assertFails(organizers('alice'));
    await assertFails(organizers('stranger'));
  });

  it("names the organizers' characters for the owner from the roster", async () => {
    await assertSucceeds(getDocs(collection(authed('boss'), path('players'))));
    await assertFails(getDocs(collection(authed('stranger'), path('players'))));
  });

  it('lets an organizer or the owner demote another organizer, and not a player', async () => {
    await assertFails(demote('alice', 'admin2'));
    await assertSucceeds(demote('admin', 'admin2'));
    await assertFails(updateDoc(doc(authed('admin2'), path('tasks/t1')), { active: false }));
  });

  it('lets the owner demote an organizer', async () => {
    await assertSucceeds(demote('boss', 'admin2'));
  });

  it('changes nothing but the role, and only downwards', async () => {
    const db = authed('admin');
    await assertFails(updateDoc(doc(db, path('members/admin2')), { role: 'player', epoch: 4 }));
    await assertFails(updateDoc(doc(db, path('members/alice')), { role: 'admin' }));
    await assertFails(updateDoc(doc(db, path('roles/alice')), { role: 'admin' }));
  });

  it("keeps the demoted device's role doc in step with its membership", async () => {
    // The role doc alone, the membership still admin.
    await assertFails(updateDoc(doc(authed('admin'), path('roles/admin2')), { role: 'player' }));
  });
});

describe('the owner reads nothing secret', () => {
  it('neither reservations, bids, nor round results, history, notices or codes', async () => {
    const owner = authed('boss');
    await assertFails(getDoc(doc(owner, path('reservations/p1'))));
    await assertFails(getDocs(collection(owner, path('reservations'))));
    await assertFails(getDoc(doc(owner, path('rewardBids/p1_r1'))));
    await assertFails(
      getDocs(query(collection(owner, path('rewardBids')), where('playerId', '==', 'p1'))),
    );
    await assertFails(getDoc(doc(owner, path('players/p1/roundResults/1'))));
    // Public profiles are on in this group; its history is still for its members only.
    await assertFails(getDocs(collection(owner, path('players/p1/ledger'))));
    await assertFails(getDocs(collection(owner, path('players/p1/notices'))));
    await assertFails(getDoc(doc(owner, path('players/p1/private/auth'))));
    await assertFails(getDoc(doc(owner, path('private/config'))));
    await assertFails(getDoc(doc(owner, path('roles/alice'))));
  });

  it('nor the rest of the game, which is for members, but the tasks and rewards to copy', async () => {
    const owner = authed('boss');
    // A new group may copy this one's catalog (spec 4).
    await assertSucceeds(getDocs(collection(owner, path('tasks'))));
    await assertSucceeds(getDocs(collection(owner, path('rewards'))));
    await assertFails(getDocs(collection(owner, path('taskClaims'))));
    await assertFails(getDocs(collection(owner, path('polls'))));
    await assertFails(getDocs(collection(owner, path('purchases'))));
  });

  it('until they join like anyone else', async () => {
    await join('boss', INVITE, 'admin');
    await assertSucceeds(getDocs(collection(authed('boss'), path('reservations'))));
  });
});
