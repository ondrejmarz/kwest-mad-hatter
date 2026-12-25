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
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

/**
 * The rules are the whole security model (spec 11) — there is no backend to fall back on.
 * These tests are written as an attacker (spec 15.10): the "denies" must fail, the "allows"
 * must pass. Baseline data is seeded via the rules-disabled context before each test.
 */
describe('group terms', () => {
  it('requires the current acceptance of the claimed character for game access', async () => {
    const group = 'turnuses/' + T;
    const admin = authed('admin'),
      alice = authed('alice'),
      bob = authed('bob');
    const terms = { terms: 'First', termsVersion: 1 };
    await assertFails(updateDoc(doc(alice, group), terms));
    await assertSucceeds(updateDoc(doc(admin, group), terms));
    const receipt = path('players/p1/acceptances/1');
    const accept = { acceptedAt: serverTimestamp() };
    const tasks = collection(alice, path('tasks'));
    await assertFails(getDocs(tasks));
    await assertFails(setDoc(doc(bob, receipt), accept));
    await assertFails(setDoc(doc(alice, path('players/p1/acceptances/2')), accept));
    await assertSucceeds(setDoc(doc(alice, receipt), accept));
    await assertSucceeds(getDocs(tasks));
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await updateDoc(doc(db, path('players/p1')), { ownerUids: ['alice', 'dan'] });
      await setDoc(doc(db, path('ownerIndex/dan')), { playerId: 'p1' });
    });
    const secondDevice = authed('dan');
    await assertSucceeds(getDoc(doc(secondDevice, receipt)));
    await assertSucceeds(getDocs(collection(secondDevice, path('tasks'))));
    await assertFails(updateDoc(doc(admin, group), { terms: 'Second' }));
    await assertSucceeds(updateDoc(doc(admin, group), { terms: 'Second', termsVersion: 2 }));
    await assertFails(getDocs(tasks));
    await assertSucceeds(updateDoc(doc(admin, group), { terms: '', termsVersion: 3 }));
    await assertSucceeds(getDocs(tasks));
  });
});

const T = 'demo';
let env: RulesTestEnvironment;

const authed = (uid: string) => env.authenticatedContext(uid).firestore();
const anon = () => env.unauthenticatedContext().firestore();
const path = (suffix: string): string => `turnuses/${T}/${suffix}`;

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

    await setDoc(doc(db, `turnuses/${T}`), {
      name: 'Demo',
      slug: 'demo',
      currentDay: 1,
      dayLocked: false,
    });
    await put('private/config', { playerCode: 'PLAY01', adminCode: 'ADMIN1' });

    for (const [uid, role] of [
      ['admin', 'admin'],
      ['alice', 'player'],
      ['bob', 'player'],
      ['carol', 'player'],
      ['dan', 'player'],
    ] as const) {
      await put(`members/${uid}`, { role });
      await put(`roles/${uid}`, { role });
    }

    const player = (over: Record<string, unknown>): Record<string, unknown> => ({
      name: 'X',
      coins: 100,
      status: 'approved',
      ownerUids: [],
      needsPick: false,
      activeTask: null,
      createdByUid: 'admin',
      ...over,
    });
    await put(
      'players/p1',
      player({
        name: 'Alice',
        ownerUids: ['alice'],
        activeTask: {
          taskId: 't1',
          name: 'T',
          description: '',
          category: 'c',
          difficulty: 1,
          coinReward: 150,
          partnerNames: [],
        },
      }),
    );
    await put('players/p2', player({ name: 'Bob', ownerUids: ['bob'] }));
    await put('players/p3', player({ name: 'Free', coins: 0, needsPick: true }));
    await put('players/p4', player({ name: 'Carol', ownerUids: ['carol'] }));
    await put('players/p5', player({ name: 'Pending', status: 'pending', coins: 0 }));
    await put('players/p1/private/auth', { recoveryPin: '1234' });
    await put('players/p3/private/auth', { recoveryPin: '4321' });

    await put('ownerIndex/alice', { playerId: 'p1' });
    await put('ownerIndex/bob', { playerId: 'p2' });
    await put('ownerIndex/carol', { playerId: 'p4' });

    await put('tasks/t1', {
      name: 'T',
      category: 'c',
      difficulty: 1,
      active: true,
      coinReward: 150,
      minPlayers: 1,
      maxPlayers: 1,
    });
    await put('tasks/g1', {
      name: 'G',
      category: 'c',
      difficulty: 1,
      active: true,
      coinReward: 150,
      minPlayers: 2,
      maxPlayers: 3,
    });
    await put('rewards/r1', { name: 'R', price: 10, form: 'reward', active: true });
    await put('rewards/r2', { name: 'R2', price: 10, form: 'reward', active: true });

    await put('reservations/p1', {
      day: 2,
      taskId: 't1',
      taskName: { cs: 'T', en: '', de: '' },
      minPlayers: 2,
      maxPlayers: 2,
      invitees: ['p2'],
      responses: {},
      createdAt: serverTimestamp(),
    });
    await put('rewardBids/p1_r1', {
      playerId: 'p1',
      day: 1,
      rewardId: 'r1',
      amount: 20,
      createdAt: serverTimestamp(),
    });
  });
});

describe('reads', () => {
  it('denies a non-member reading players', async () => {
    await assertFails(getDocs(collection(authed('stranger'), path('players'))));
    await assertFails(getDocs(collection(anon(), path('players'))));
  });

  it('lets a member read players', async () => {
    await assertSucceeds(getDocs(collection(authed('alice'), path('players'))));
  });

  it('hides the turnus codes from everyone, including admins', async () => {
    await assertFails(getDoc(doc(authed('alice'), path('private/config'))));
    await assertFails(getDoc(doc(authed('admin'), path('private/config'))));
  });

  it('hides recovery PINs from everyone, even the character owner', async () => {
    await assertFails(getDoc(doc(authed('alice'), path('players/p1/private/auth'))));
    await assertFails(getDoc(doc(authed('admin'), path('players/p1/private/auth'))));
  });

  it("hides other members' membership", async () => {
    await assertFails(getDoc(doc(authed('alice'), path('members/bob'))));
  });

  it('lets a member read only their own role', async () => {
    await assertSucceeds(getDoc(doc(authed('alice'), path('roles/alice'))));
    await assertFails(getDoc(doc(authed('alice'), path('roles/bob'))));
  });
});

describe('coin ledger', () => {
  const entry = {
    kind: 'adjust',
    day: 1,
    delta: 10,
    note: 'x',
    seq: 0,
    createdAt: serverTimestamp(),
  };

  it('lets the character owner read their own ledger', async () => {
    await assertSucceeds(getDocs(collection(authed('alice'), path('players/p1/ledger'))));
  });

  it("denies reading another player's ledger", async () => {
    await assertFails(getDocs(collection(authed('bob'), path('players/p1/ledger'))));
    await assertFails(getDocs(collection(authed('stranger'), path('players/p1/ledger'))));
  });

  it('lets an admin read any ledger and append entries', async () => {
    await assertSucceeds(getDocs(collection(authed('admin'), path('players/p1/ledger'))));
    await assertSucceeds(setDoc(doc(authed('admin'), path('players/p1/ledger/e1')), entry));
  });

  it('forbids players from writing ledger entries, even their own', async () => {
    await assertFails(setDoc(doc(authed('alice'), path('players/p1/ledger/e1')), entry));
  });

  it('lets only an organizer mark an adjustment undone, never a player on any history', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), path('players/p1/ledger/e1')), entry);
      await setDoc(doc(ctx.firestore(), path('players/p2/ledger/e1')), entry);
    });
    // Their own history and someone else's alike: no undo mark, no undo entry.
    await assertFails(
      updateDoc(doc(authed('alice'), path('players/p1/ledger/e1')), { revertedBy: 'e2' }),
    );
    await assertFails(
      updateDoc(doc(authed('alice'), path('players/p2/ledger/e1')), { revertedBy: 'e2' }),
    );
    await assertFails(
      setDoc(doc(authed('alice'), path('players/p2/ledger/e2')), { ...entry, revertsId: 'e1' }),
    );
    await assertSucceeds(
      updateDoc(doc(authed('admin'), path('players/p1/ledger/e1')), { revertedBy: 'e2' }),
    );
    await assertSucceeds(
      setDoc(doc(authed('admin'), path('players/p1/ledger/e2')), {
        ...entry,
        delta: -10,
        revertsId: 'e1',
      }),
    );
  });

  it('opens every ledger to members while public profiles are on, even without a character', async () => {
    await env.withSecurityRulesDisabled((ctx) =>
      updateDoc(doc(ctx.firestore(), `turnuses/${T}`), { publicProfiles: true }),
    );
    await assertSucceeds(getDocs(collection(authed('bob'), path('players/p1/ledger'))));
    await assertSucceeds(getDocs(collection(authed('dan'), path('players/p1/ledger'))));
    await assertFails(getDocs(collection(authed('stranger'), path('players/p1/ledger'))));
    await assertFails(setDoc(doc(authed('bob'), path('players/p1/ledger/e1')), entry));
  });
});

describe('round results', () => {
  const result = {
    playerId: 'p1',
    day: 1,
    coinsBefore: 100,
    coinsAfterSettlement: 250,
    coinsAfter: 250,
    task: { outcome: 'completed', taskName: null, partnerNames: [], delta: 150, nominal: 150 },
    reservation: null,
    lapsedInvites: [],
    bids: [],
    targetedBy: [],
    createdAt: serverTimestamp(),
  };

  it('lets the character owner read their own round result', async () => {
    await assertSucceeds(getDoc(doc(authed('alice'), path('players/p1/roundResults/1'))));
  });

  it("denies another player or a stranger reading someone's round result", async () => {
    await assertFails(getDoc(doc(authed('bob'), path('players/p1/roundResults/1'))));
    await assertFails(getDoc(doc(authed('stranger'), path('players/p1/roundResults/1'))));
  });

  it('keeps it private even while public profiles are on', async () => {
    await env.withSecurityRulesDisabled((ctx) =>
      updateDoc(doc(ctx.firestore(), `turnuses/${T}`), { publicProfiles: true }),
    );
    await assertFails(getDoc(doc(authed('bob'), path('players/p1/roundResults/1'))));
    await assertFails(getDoc(doc(authed('dan'), path('players/p1/roundResults/1'))));
  });

  it('lets an admin read and write any round result', async () => {
    await assertSucceeds(setDoc(doc(authed('admin'), path('players/p1/roundResults/1')), result));
    await assertSucceeds(getDoc(doc(authed('admin'), path('players/p1/roundResults/1'))));
  });

  it('forbids players from writing round results, even their own', async () => {
    await assertFails(setDoc(doc(authed('alice'), path('players/p1/roundResults/1')), result));
  });

  it('lets the character owner delete their own result by accepting it, nobody else', async () => {
    await assertFails(deleteDoc(doc(authed('bob'), path('players/p1/roundResults/1'))));
    await assertSucceeds(deleteDoc(doc(authed('alice'), path('players/p1/roundResults/1'))));
  });
});

describe('reservations are secret', () => {
  it("denies an uninvolved member reading someone else's reservation", async () => {
    await assertFails(getDoc(doc(authed('carol'), path('reservations/p1'))));
  });

  it('lets the initiator and the invited partner read it', async () => {
    await assertSucceeds(getDoc(doc(authed('alice'), path('reservations/p1'))));
    await assertSucceeds(getDoc(doc(authed('bob'), path('reservations/p1'))));
  });

  it('lets the owner change their own reservation', async () => {
    await assertSucceeds(
      updateDoc(doc(authed('alice'), path('reservations/p1')), { taskId: 't2' }),
    );
    await assertSucceeds(deleteDoc(doc(authed('alice'), path('reservations/p1'))));
  });

  it('lets an invited player accept by setting only their own response', async () => {
    await assertSucceeds(
      updateDoc(doc(authed('bob'), path('reservations/p1')), { responses: { p2: 'accepted' } }),
    );
  });

  it('lets an invited player decline the same way', async () => {
    await assertSucceeds(
      updateDoc(doc(authed('bob'), path('reservations/p1')), { responses: { p2: 'declined' } }),
    );
  });

  it("forbids an invitee writing someone else's response", async () => {
    await assertFails(
      updateDoc(doc(authed('bob'), path('reservations/p1')), { responses: { p3: 'accepted' } }),
    );
  });

  it('forbids an invitee touching another field', async () => {
    await assertFails(updateDoc(doc(authed('bob'), path('reservations/p1')), { taskId: 't2' }));
  });

  it('does not let an uninvolved member delete a reservation', async () => {
    await assertFails(deleteDoc(doc(authed('carol'), path('reservations/p1'))));
  });

  // A pair is done together or not at all: once the partner has accepted, either member cancels it.
  it('lets the partner who accepted cancel the pair for both', async () => {
    await assertSucceeds(
      updateDoc(doc(authed('bob'), path('reservations/p1')), { responses: { p2: 'accepted' } }),
    );
    await assertSucceeds(deleteDoc(doc(authed('bob'), path('reservations/p1'))));
  });

  it('does not let an invitee who has not accepted delete the pair', async () => {
    await assertFails(deleteDoc(doc(authed('bob'), path('reservations/p1'))));
  });
});

describe('leaving a pair task releases the partner', () => {
  const pairTask = (partnerId: string): Record<string, unknown> => ({
    taskId: 'pr',
    name: 'P',
    description: '',
    difficulty: 1,
    coinReward: 150,
    partnerIds: [partnerId],
    partnerNames: ['X'],
  });
  const soloT1 = {
    taskId: 't1',
    name: 'T',
    description: '',
    difficulty: 1,
    coinReward: 150,
    partnerIds: [],
    partnerNames: [],
  };

  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await updateDoc(doc(db, path('players/p1')), { activeTask: pairTask('p2') });
      await updateDoc(doc(db, path('players/p2')), { activeTask: pairTask('p1') });
      await updateDoc(doc(db, path('players/p4')), { activeTask: soloT1 });
    });
  });

  it('lets a member switch away and clear the partner in the same commit', async () => {
    const db = authed('alice');
    const batch = writeBatch(db);
    batch.update(doc(db, path('players/p1')), { activeTask: soloT1, needsPick: false });
    batch.update(doc(db, path('players/p2')), { activeTask: null, needsPick: true });
    await assertSucceeds(batch.commit());
  });

  it('refuses to clear a partner who is still on the pair task', async () => {
    await assertFails(
      updateDoc(doc(authed('alice'), path('players/p2')), { activeTask: null, needsPick: true }),
    );
    await assertFails(
      updateDoc(doc(authed('carol'), path('players/p2')), { activeTask: null, needsPick: true }),
    );
  });

  it("refuses to clear someone's solo task", async () => {
    await assertFails(
      updateDoc(doc(authed('alice'), path('players/p4')), { activeTask: null, needsPick: true }),
    );
  });

  it('refuses to hand the released partner anything but an empty task', async () => {
    const db = authed('alice');
    const batch = writeBatch(db);
    batch.update(doc(db, path('players/p1')), { activeTask: soloT1, needsPick: false });
    batch.update(doc(db, path('players/p2')), { activeTask: soloT1, needsPick: false });
    await assertFails(batch.commit());
  });
});

describe('notices about a pair', () => {
  const pairNotice = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
    kind: 'inviteWithdrawn',
    round: 'next',
    fromPlayerId: 'p1',
    fromName: 'Alice',
    taskId: 't1',
    taskName: { cs: 'T', en: '', de: '' },
    day: 1,
    createdAt: serverTimestamp(),
    ...over,
  });
  const inbox = (db: ReturnType<typeof authed>, pid: string) =>
    doc(collection(db, path(`players/${pid}/notices`)));
  const pairTask = (taskId: string, partnerId: string): Record<string, unknown> => ({
    taskId,
    name: { cs: 'P', en: '', de: '' },
    description: { cs: '', en: '', de: '' },
    difficulty: 1,
    coinReward: 150,
    partnerIds: [partnerId],
    partnerNames: ['X'],
  });
  const seedPairTask = (): Promise<void> =>
    env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await updateDoc(doc(db, path('players/p1')), { activeTask: pairTask('pr', 'p2') });
      await updateDoc(doc(db, path('players/p2')), { activeTask: pairTask('pr', 'p1') });
    });

  it('lets the initiator tell the invitee in the commit that withdraws the invite', async () => {
    const db = authed('alice');
    const batch = writeBatch(db);
    batch.delete(doc(db, path('reservations/p1')));
    batch.set(inbox(db, 'p2'), pairNotice());
    await assertSucceeds(batch.commit());
  });

  it('refuses a notice without the change it tells about', async () => {
    await assertFails(setDoc(inbox(authed('alice'), 'p2'), pairNotice()));
  });

  it("refuses a notice under someone else's name, or from outside the pair", async () => {
    const db = authed('alice');
    const forged = writeBatch(db);
    forged.delete(doc(db, path('reservations/p1')));
    forged.set(inbox(db, 'p2'), pairNotice({ fromName: 'Bob' }));
    await assertFails(forged.commit());
    await assertFails(
      setDoc(inbox(authed('carol'), 'p2'), pairNotice({ fromPlayerId: 'p4', fromName: 'Carol' })),
    );
  });

  it('lets only the player and admins read their notices, and the player clear them', async () => {
    await env.withSecurityRulesDisabled((ctx) =>
      setDoc(doc(ctx.firestore(), path('players/p2/notices/n1')), pairNotice()),
    );
    await assertSucceeds(getDoc(doc(authed('bob'), path('players/p2/notices/n1'))));
    await assertSucceeds(getDoc(doc(authed('admin'), path('players/p2/notices/n1'))));
    await assertFails(getDoc(doc(authed('alice'), path('players/p2/notices/n1'))));
    await assertFails(
      updateDoc(doc(authed('bob'), path('players/p2/notices/n1')), { fromName: 'X' }),
    );
    await assertSucceeds(deleteDoc(doc(authed('bob'), path('players/p2/notices/n1'))));
  });

  it('lets a partner leaving the pair task tell the one it leaves behind', async () => {
    await seedPairTask();
    const db = authed('alice');
    const left = pairNotice({ kind: 'partnerLeft', round: 'current', taskId: 'pr' });
    const batch = writeBatch(db);
    batch.update(doc(db, path('players/p1')), {
      activeTask: { ...pairTask('t1', 'p2'), partnerIds: [], partnerNames: [] },
      needsPick: false,
    });
    batch.update(doc(db, path('players/p2')), { activeTask: null, needsPick: true });
    batch.set(inbox(db, 'p2'), left);
    await assertSucceeds(batch.commit());
    await assertFails(setDoc(inbox(authed('carol'), 'p1'), left));
  });

  it('lets a member call off the pair task for both, never leaving the partner on it', async () => {
    await seedPairTask();
    const db = authed('alice');
    await assertFails(
      updateDoc(doc(db, path('players/p1')), { activeTask: null, needsPick: true }),
    );
    const batch = writeBatch(db);
    batch.update(doc(db, path('players/p1')), { activeTask: null, needsPick: true });
    batch.update(doc(db, path('players/p2')), { activeTask: null, needsPick: true });
    await assertSucceeds(batch.commit());
  });

  it('refuses to call off a pair task while switching tasks is off', async () => {
    await seedPairTask();
    await env.withSecurityRulesDisabled((ctx) =>
      updateDoc(doc(ctx.firestore(), `turnuses/${T}`), { allowTaskSwitch: false }),
    );
    const db = authed('alice');
    const batch = writeBatch(db);
    batch.update(doc(db, path('players/p1')), { activeTask: null, needsPick: true });
    batch.update(doc(db, path('players/p2')), { activeTask: null, needsPick: true });
    await assertFails(batch.commit());
  });

  it('lets the initiator tell the invitee of a same-round pick withdrawn before the answer', async () => {
    await env.withSecurityRulesDisabled((ctx) =>
      setDoc(doc(ctx.firestore(), path('taskClaims/1_t1')), {
        day: 1,
        taskId: 't1',
        playerId: 'p1',
        invitee: 'p2',
        accepted: false,
      }),
    );
    const db = authed('alice');
    const withdrawn = pairNotice({ round: 'current' });
    await assertFails(setDoc(inbox(db, 'p2'), withdrawn));
    const batch = writeBatch(db);
    batch.delete(doc(db, path('taskClaims/1_t1')));
    batch.set(inbox(db, 'p2'), withdrawn);
    await assertSucceeds(batch.commit());
  });
});

describe('reward bids are secret', () => {
  const bid = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
    playerId: 'p1',
    day: 1,
    rewardId: 'r2',
    amount: 20,
    createdAt: serverTimestamp(),
    ...over,
  });

  it("denies any other member reading someone's sealed bid", async () => {
    await assertFails(getDoc(doc(authed('carol'), path('rewardBids/p1_r1'))));
    await assertFails(getDoc(doc(authed('bob'), path('rewardBids/p1_r1'))));
  });

  it('lets the bidder and an admin read it', async () => {
    await assertSucceeds(getDoc(doc(authed('alice'), path('rewardBids/p1_r1'))));
    await assertSucceeds(getDoc(doc(authed('admin'), path('rewardBids/p1_r1'))));
  });

  it('lets the bidder list their own bids but not query for another player’s', async () => {
    const bids = (uid: string) => collection(authed(uid), path('rewardBids'));
    await assertSucceeds(getDocs(query(bids('alice'), where('playerId', '==', 'p1'))));
    await assertFails(getDocs(query(bids('bob'), where('playerId', '==', 'p1'))));
  });

  it('lets the bidder change and withdraw their own bid', async () => {
    await assertSucceeds(updateDoc(doc(authed('alice'), path('rewardBids/p1_r1')), { amount: 50 }));
    await assertSucceeds(deleteDoc(doc(authed('alice'), path('rewardBids/p1_r1'))));
  });

  it('lets the bidder place a second bid on another reward', async () => {
    await assertSucceeds(setDoc(doc(authed('alice'), path('rewardBids/p1_r2')), bid()));
  });

  it('rejects a bid whose id does not match its (player, reward)', async () => {
    await assertFails(setDoc(doc(authed('alice'), path('rewardBids/p1_rX')), bid()));
  });

  it("rejects creating a bid under another player's id", async () => {
    await assertFails(
      setDoc(doc(authed('alice'), path('rewardBids/p2_r2')), bid({ playerId: 'p2' })),
    );
  });

  it("forbids a member writing someone else's bid", async () => {
    await assertFails(updateDoc(doc(authed('carol'), path('rewardBids/p1_r1')), { amount: 50 }));
    await assertFails(deleteDoc(doc(authed('carol'), path('rewardBids/p1_r1'))));
  });

  it('freezes raising and withdrawing bids while the day is locked', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), `turnuses/${T}`), {
        name: 'Demo',
        slug: 'demo',
        currentDay: 1,
        dayLocked: true,
      });
    });
    await assertFails(updateDoc(doc(authed('alice'), path('rewardBids/p1_r1')), { amount: 50 }));
    await assertFails(deleteDoc(doc(authed('alice'), path('rewardBids/p1_r1'))));
  });
});

describe('same-day task pick', () => {
  const activeT1 = {
    taskId: 't1',
    name: 'T',
    description: '',
    difficulty: 1,
    coinReward: 150,
    partnerNames: [],
  };

  it('lets a player take an open task for today when the coins match the catalog', async () => {
    await assertSucceeds(
      updateDoc(doc(authed('alice'), path('players/p1')), {
        activeTask: activeT1,
        needsPick: false,
      }),
    );
  });

  it('rejects a pick that inflates the reward', async () => {
    await assertFails(
      updateDoc(doc(authed('alice'), path('players/p1')), {
        activeTask: { ...activeT1, coinReward: 9999 },
        needsPick: false,
      }),
    );
  });

  it('rejects taking a non-solo task for today', async () => {
    await assertFails(
      updateDoc(doc(authed('alice'), path('players/p1')), {
        activeTask: { ...activeT1, taskId: 'g1' },
        needsPick: false,
      }),
    );
  });

  it('lets the owner claim the task marker but not on behalf of someone else', async () => {
    await assertSucceeds(
      setDoc(doc(authed('alice'), path('taskClaims/1_t1')), {
        day: 1,
        taskId: 't1',
        playerId: 'p1',
      }),
    );
    await assertFails(
      setDoc(doc(authed('alice'), path('taskClaims/1_t2')), {
        day: 1,
        taskId: 't2',
        playerId: 'p2',
      }),
    );
  });

  it('freezes the pick and the claim while the day is locked', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), `turnuses/${T}`), {
        name: 'Demo',
        slug: 'demo',
        currentDay: 1,
        dayLocked: true,
      });
    });
    await assertFails(
      updateDoc(doc(authed('alice'), path('players/p1')), {
        activeTask: activeT1,
        needsPick: false,
      }),
    );
    await assertFails(
      setDoc(doc(authed('alice'), path('taskClaims/1_t1')), {
        day: 1,
        taskId: 't1',
        playerId: 'p1',
      }),
    );
  });
});

describe('task switching can be turned off', () => {
  const solo = (taskId: string): Record<string, unknown> => ({
    taskId,
    name: 'T',
    description: '',
    difficulty: 1,
    coinReward: 150,
    partnerIds: [],
    partnerNames: [],
  });

  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, `turnuses/${T}`), { allowTaskSwitch: false }, { merge: true });
      await setDoc(doc(db, path('tasks/t2')), {
        name: 'T2',
        category: 'c',
        difficulty: 1,
        active: true,
        coinReward: 150,
        minPlayers: 1,
        maxPlayers: 1,
      });
    });
  });

  it('refuses a player who already holds a task a swap', async () => {
    await assertFails(
      updateDoc(doc(authed('alice'), path('players/p1')), {
        activeTask: solo('t2'),
        needsPick: false,
      }),
    );
  });

  it('still lets a player without a task take one', async () => {
    await assertSucceeds(
      updateDoc(doc(authed('bob'), path('players/p2')), {
        activeTask: solo('t1'),
        needsPick: false,
      }),
    );
  });
});

describe('an abandoned claim marker can be released', () => {
  const claim = (over: Record<string, unknown>): Record<string, unknown> => ({
    day: 1,
    taskId: 't1',
    playerId: 'p2',
    ...over,
  });
  const seedClaim = (data: Record<string, unknown>): Promise<void> =>
    env.withSecurityRulesDisabled((ctx) =>
      setDoc(doc(ctx.firestore(), path('taskClaims/1_t1')), data),
    );

  it('lets anyone release a solo claim whose holder no longer has the task', async () => {
    await seedClaim(claim({}));
    await assertSucceeds(deleteDoc(doc(authed('carol'), path('taskClaims/1_t1'))));
  });

  it('keeps a claim whose holder still has the task', async () => {
    await seedClaim(claim({ playerId: 'p1' }));
    await assertFails(deleteDoc(doc(authed('carol'), path('taskClaims/1_t1'))));
  });

  it("never lets an outsider cancel someone else's pending pair invite", async () => {
    await seedClaim(claim({ invitee: 'p4', accepted: false }));
    await assertFails(deleteDoc(doc(authed('alice'), path('taskClaims/1_t1'))));
  });
});

describe('answering a same-round pair invite', () => {
  // p2 (bob) invited p4 (carol) to t1 for the current round.
  const pending = { day: 1, taskId: 't1', playerId: 'p2', invitee: 'p4', accepted: false };
  const seedClaim = (data: Record<string, unknown>): Promise<void> =>
    env.withSecurityRulesDisabled((ctx) =>
      setDoc(doc(ctx.firestore(), path('taskClaims/1_t1')), data),
    );
  const ownClaim = { day: 1, taskId: 't1', playerId: 'p1' };

  it('lets only the invitee decline, by marking the claim declined', async () => {
    await seedClaim(pending);
    const claim = (uid: string) => doc(authed(uid), path('taskClaims/1_t1'));
    await assertFails(updateDoc(claim('alice'), { declined: true }));
    await assertFails(updateDoc(claim('bob'), { declined: true }));
    await assertSucceeds(updateDoc(claim('carol'), { declined: true }));
  });

  it('refuses to accept an invite that was declined', async () => {
    await seedClaim({ ...pending, declined: true });
    await assertFails(updateDoc(doc(authed('carol'), path('taskClaims/1_t1')), { accepted: true }));
  });

  it('frees a declined claim for anyone to take over with their own', async () => {
    await seedClaim({ ...pending, declined: true });
    await assertSucceeds(setDoc(doc(authed('alice'), path('taskClaims/1_t1')), ownClaim));
  });

  it('keeps a pending claim from being taken over', async () => {
    await seedClaim(pending);
    await assertFails(setDoc(doc(authed('alice'), path('taskClaims/1_t1')), ownClaim));
  });
});

describe('a player cannot tamper with their own document', () => {
  it('denies raising their own coins', async () => {
    await assertFails(updateDoc(doc(authed('alice'), path('players/p1')), { coins: 9999 }));
  });

  it('denies self-approval', async () => {
    await assertFails(updateDoc(doc(authed('alice'), path('players/p1')), { status: 'pending' }));
  });

  it('denies overwriting activeTask.coinReward', async () => {
    await assertFails(
      updateDoc(doc(authed('alice'), path('players/p1')), {
        activeTask: {
          taskId: 't1',
          name: 'T',
          description: '',
          category: 'c',
          difficulty: 1,
          coinReward: 9999,
          partnerNames: [],
        },
      }),
    );
  });

  it('denies a member approving a pending player', async () => {
    await assertFails(updateDoc(doc(authed('alice'), path('players/p5')), { status: 'approved' }));
  });
});

describe('character claiming', () => {
  it('requires a PIN even for a free, approved character', async () => {
    await assertFails(updateDoc(doc(authed('dan'), path('players/p3')), { ownerUids: ['dan'] }));
  });

  it('lets a member claim a free character with the correct PIN', async () => {
    const db = authed('dan');
    await assertSucceeds(setDoc(doc(db, path('claimAttempts/dan')), { pin: '4321' }));
    await assertSucceeds(updateDoc(doc(db, path('players/p3')), { ownerUids: ['dan'] }));
  });

  it('forbids claiming an owned character without a matching PIN', async () => {
    await assertFails(
      updateDoc(doc(authed('bob'), path('players/p1')), { ownerUids: ['alice', 'bob'] }),
    );
  });

  it('lets a second device join with the correct PIN', async () => {
    const db = authed('bob');
    await assertSucceeds(setDoc(doc(db, path('claimAttempts/bob')), { pin: '1234' }));
    await assertSucceeds(updateDoc(doc(db, path('players/p1')), { ownerUids: ['alice', 'bob'] }));
  });

  it('rejects a wrong PIN', async () => {
    const db = authed('bob');
    await assertSucceeds(setDoc(doc(db, path('claimAttempts/bob')), { pin: '0000' }));
    await assertFails(updateDoc(doc(db, path('players/p1')), { ownerUids: ['alice', 'bob'] }));
  });

  it('lets an owner release their own character (no PIN needed to leave)', async () => {
    const db = authed('carol');
    const batch = writeBatch(db);
    batch.update(doc(db, path('players/p4')), { ownerUids: [] });
    batch.delete(doc(db, path('ownerIndex/carol')));
    await assertSucceeds(batch.commit());
  });

  it('refuses a release that keeps the device acting as the character', async () => {
    await assertFails(updateDoc(doc(authed('carol'), path('players/p4')), { ownerUids: [] }));
  });

  it('forbids stripping someone else from a character', async () => {
    await assertFails(updateDoc(doc(authed('dan'), path('players/p4')), { ownerUids: [] }));
  });
});

describe('character access', () => {
  const pinDoc = (uid: string, pid: string) =>
    doc(authed(uid), path(`players/${pid}/private/auth`));
  const attempt = (uid: string, pin: string) =>
    setDoc(doc(authed(uid), path(`claimAttempts/${uid}`)), { pin });

  it('lets the owner change the PIN by proving the current one', async () => {
    await attempt('alice', '1234');
    await assertSucceeds(setDoc(pinDoc('alice', 'p1'), { recoveryPin: '9876' }));
    // The new PIN is the one a claim now needs.
    await attempt('bob', '1234');
    await assertFails(
      updateDoc(doc(authed('bob'), path('players/p1')), { ownerUids: ['alice', 'bob'] }),
    );
    // Like the app, a used attempt is deleted before the next one (attempts are create-only).
    await deleteDoc(doc(authed('bob'), path('claimAttempts/bob')));
    await attempt('bob', '9876');
    await assertSucceeds(
      updateDoc(doc(authed('bob'), path('players/p1')), { ownerUids: ['alice', 'bob'] }),
    );
  });

  it('refuses a PIN change without the current PIN, or from anyone but the owner', async () => {
    await assertFails(setDoc(pinDoc('alice', 'p1'), { recoveryPin: '9876' }));
    await attempt('alice', '0000');
    await assertFails(setDoc(pinDoc('alice', 'p1'), { recoveryPin: '9876' }));
    await attempt('bob', '1234');
    await assertFails(setDoc(pinDoc('bob', 'p1'), { recoveryPin: '9876' }));
  });

  it('accepts only a 4-digit PIN from the owner', async () => {
    await attempt('alice', '1234');
    await assertFails(setDoc(pinDoc('alice', 'p1'), { recoveryPin: '98' }));
    await assertFails(setDoc(pinDoc('alice', 'p1'), { recoveryPin: '9876', extra: true }));
  });

  it('lets an admin set any PIN without knowing the old one', async () => {
    await assertSucceeds(setDoc(pinDoc('admin', 'p1'), { recoveryPin: '5555' }));
  });

  it('lets an admin release a character from all its devices, and only an admin', async () => {
    const release = (uid: string) => {
      const db = authed(uid);
      const batch = writeBatch(db);
      batch.update(doc(db, path('players/p1')), { ownerUids: [] });
      batch.delete(doc(db, path('ownerIndex/alice')));
      return batch.commit();
    };
    await assertFails(release('bob'));
    await assertSucceeds(release('admin'));
    // Alice no longer acts as p1.
    await assertFails(getDocs(collection(authed('alice'), path('players/p1/ledger'))));
  });
});

describe('group code reset', () => {
  const reset = (uid: string, epoch = 1) => {
    const db = authed(uid);
    const batch = writeBatch(db);
    batch.set(doc(db, path('private/config')), { playerCode: 'NEW001' }, { merge: true });
    batch.update(doc(db, `turnuses/${T}`), { memberEpoch: epoch });
    batch.update(doc(db, path(`members/${uid}`)), { epoch });
    batch.update(doc(db, path(`roles/${uid}`)), { epoch });
    return batch.commit();
  };
  const rejoin = async (uid: string, code: string, epoch: number) => {
    const db = authed(uid);
    await setDoc(doc(db, path(`joinAttempts/${uid}`)), { code });
    const batch = writeBatch(db);
    batch.set(doc(db, path(`members/${uid}`)), { role: 'player', epoch });
    batch.set(doc(db, path(`roles/${uid}`)), { role: 'player', epoch });
    return batch.commit();
  };

  it('lets only an admin reset it', async () => {
    await assertFails(reset('alice'));
    await assertSucceeds(reset('admin'));
  });

  it('signs every other device out, characters included, and keeps the admin in', async () => {
    await reset('admin');
    await assertFails(getDoc(doc(authed('alice'), path('players/p1'))));
    await assertFails(getDocs(collection(authed('alice'), path('players/p1/ledger'))));
    await assertFails(updateDoc(doc(authed('alice'), path('reservations/p1')), { taskId: 't2' }));
    await assertSucceeds(getDoc(doc(authed('admin'), path('players/p1'))));
  });

  it('takes the device back with the new code, its character still on it', async () => {
    await reset('admin');
    await assertFails(setDoc(doc(authed('alice'), path('joinAttempts/alice')), { code: 'PLAY01' }));
    await assertSucceeds(rejoin('alice', 'NEW001', 1));
    await assertSucceeds(getDocs(collection(authed('alice'), path('players/p1/ledger'))));
  });

  it('never joins a device into an old generation', async () => {
    await reset('admin');
    await assertFails(rejoin('newbie', 'NEW001', 0));
  });

  it('lets nobody but the resetting admin move their own membership on', async () => {
    await assertFails(updateDoc(doc(authed('alice'), path('members/alice')), { epoch: 1 }));
    await reset('admin');
    await assertFails(updateDoc(doc(authed('alice'), path('members/alice')), { epoch: 1 }));
  });

  it('keeps the role doc in step with the membership generation', async () => {
    await assertFails(
      setDoc(doc(authed('alice'), path('roles/alice')), { role: 'player', epoch: 3 }),
    );
  });
});

describe('admin-only writes', () => {
  it('denies a player writing tasks, rewards or the turnus', async () => {
    await assertFails(updateDoc(doc(authed('alice'), path('tasks/t1')), { active: false }));
    await assertFails(updateDoc(doc(authed('alice'), path('rewards/r1')), { price: 0 }));
    await assertFails(updateDoc(doc(authed('alice'), `turnuses/${T}`), { currentDay: 99 }));
  });

  it('lets an admin approve a pending player and edit the catalog', async () => {
    const db = authed('admin');
    await assertSucceeds(
      updateDoc(doc(db, path('players/p5')), { status: 'approved', coins: 0, needsPick: true }),
    );
    await assertSucceeds(updateDoc(doc(db, path('tasks/t1')), { active: false }));
    await assertSucceeds(
      setDoc(doc(db, path('private/config')), { playerCode: 'NEW1', adminCode: 'NEW2' }),
    );
  });

  it('lets an admin delete a character no device holds, pending or approved', async () => {
    await assertSucceeds(deleteDoc(doc(authed('admin'), path('players/p5'))));
    await assertSucceeds(deleteDoc(doc(authed('admin'), path('players/p3'))));
    await assertSucceeds(deleteDoc(doc(authed('admin'), path('players/p3/private/auth'))));
  });

  it('never lets an admin delete a character a device still holds', async () => {
    await assertFails(deleteDoc(doc(authed('admin'), path('players/p1'))));
  });

  it('lets an admin delete a group task or reward', async () => {
    await assertSucceeds(deleteDoc(doc(authed('admin'), path('tasks/t1'))));
    await assertFails(deleteDoc(doc(authed('alice'), path('rewards/r1'))));
  });

  it('lets an admin write an owned-reward purchase but denies a player', async () => {
    const purchase = {
      day: 1,
      buyerId: 'p1',
      buyerName: 'Alice',
      rewardId: 'r1',
      rewardName: { cs: 'R', en: '', de: '' },
      description: { cs: '', en: '', de: '' },
      price: 20,
      form: 'reward',
      targetIds: [],
      targetNames: [],
      refunded: false,
      createdAt: serverTimestamp(),
    };
    await assertSucceeds(setDoc(doc(authed('admin'), path('purchases/1_r1')), purchase));
    await assertFails(setDoc(doc(authed('alice'), path('purchases/1_r1b')), purchase));
  });

  it('does not let a player delete a character', async () => {
    await assertFails(deleteDoc(doc(authed('alice'), path('players/p5'))));
  });
});

describe('turnus entry', () => {
  it('rejects a wrong code', async () => {
    await assertFails(
      setDoc(doc(authed('newbie'), path('joinAttempts/newbie')), { code: 'WRONG' }),
    );
  });

  it('accepts the correct code and lets the visitor become a member', async () => {
    const db = authed('newbie');
    await assertSucceeds(setDoc(doc(db, path('joinAttempts/newbie')), { code: 'PLAY01' }));
    await assertSucceeds(setDoc(doc(db, path('members/newbie')), { role: 'player' }));
  });

  it('does not let a player-code joiner claim the admin role', async () => {
    const db = authed('newbie');
    await assertSucceeds(setDoc(doc(db, path('joinAttempts/newbie')), { code: 'PLAY01' }));
    await assertFails(setDoc(doc(db, path('members/newbie')), { role: 'admin' }));
  });
});

describe('polls', () => {
  // Alice is p1, Bob p2; Dan is a member without a character.
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const poll = (over: Record<string, unknown>): Record<string, unknown> => ({
        title: 'Kam?',
        description: '',
        options: ['Hory', 'Voda', 'Les'],
        multiple: false,
        anonymous: true,
        deadline: null,
        closedAt: null,
        createdAt: serverTimestamp(),
        ...over,
      });
      await setDoc(doc(db, path('polls/anon')), poll({}));
      await setDoc(doc(db, path('polls/multi')), poll({ multiple: true }));
      await setDoc(doc(db, path('polls/public')), poll({ anonymous: false }));
      await setDoc(doc(db, path('polls/closed')), poll({ closedAt: serverTimestamp() }));
      await setDoc(
        doc(db, path('polls/expired')),
        poll({ deadline: new Date(Date.now() - 60_000) }),
      );
      await setDoc(doc(db, path('polls/closed/ballots/old')), { choices: [1] });
    });
  });

  // The first vote: a fresh ballot and the voter's marker pointing at it, in one commit.
  const vote = (uid: string, pollId: string, pid: string, ballot: Record<string, unknown>) => {
    const db = authed(uid);
    const batch = writeBatch(db);
    const ballotRef = doc(collection(db, path(`polls/${pollId}/ballots`)));
    batch.set(ballotRef, ballot);
    batch.set(doc(db, path(`polls/${pollId}/voters/${pid}`)), { ballotId: ballotRef.id });
    return { commit: () => batch.commit(), ballotId: ballotRef.id };
  };

  it('lets members read polls and only admins write them', async () => {
    await assertSucceeds(getDoc(doc(authed('dan'), path('polls/anon'))));
    await assertFails(updateDoc(doc(authed('alice'), path('polls/anon')), { closedAt: null }));
    await assertSucceeds(
      updateDoc(doc(authed('admin'), path('polls/anon')), { closedAt: serverTimestamp() }),
    );
  });

  it('takes a nameless vote in an anonymous poll, once per character', async () => {
    await assertSucceeds(vote('alice', 'anon', 'p1', { choices: [0] }).commit());
    await assertFails(vote('alice', 'anon', 'p1', { choices: [1] }).commit());
  });

  it('refuses a named ballot in an anonymous poll', async () => {
    await assertFails(vote('alice', 'anon', 'p1', { choices: [0], playerId: 'p1' }).commit());
  });

  it('refuses a ballot without its marker, or a marker without its ballot', async () => {
    const db = authed('alice');
    await assertFails(addBallot(db, 'anon', { choices: [0] }));
    await assertFails(setDoc(doc(db, path('polls/anon/voters/p1')), { ballotId: 'nothing' }));
  });

  it('refuses a vote for another character or without one', async () => {
    await assertFails(vote('alice', 'anon', 'p2', { choices: [0] }).commit());
    await assertFails(vote('dan', 'anon', 'p3', { choices: [0] }).commit());
  });

  it('checks the choices against the poll', async () => {
    await assertFails(vote('alice', 'anon', 'p1', { choices: [] }).commit());
    await assertFails(vote('alice', 'anon', 'p1', { choices: [0, 1] }).commit());
    await assertFails(vote('alice', 'anon', 'p1', { choices: [3] }).commit());
    await assertFails(vote('alice', 'multi', 'p1', { choices: [1, 1] }).commit());
    await assertSucceeds(vote('alice', 'multi', 'p1', { choices: [0, 2] }).commit());
  });

  it('makes a public ballot name its voter truthfully', async () => {
    await assertFails(vote('alice', 'public', 'p1', { choices: [0] }).commit());
    await assertFails(vote('alice', 'public', 'p1', { choices: [0], playerId: 'p2' }).commit());
    await assertSucceeds(vote('alice', 'public', 'p1', { choices: [0], playerId: 'p1' }).commit());
  });

  it('refuses votes once the poll is closed or past its deadline', async () => {
    await assertFails(vote('alice', 'closed', 'p1', { choices: [0] }).commit());
    await assertFails(vote('alice', 'expired', 'p1', { choices: [0] }).commit());
  });

  it('lets a voter change their own ballot only', async () => {
    const first = vote('alice', 'anon', 'p1', { choices: [0] });
    await first.commit();
    const bobs = vote('bob', 'anon', 'p2', { choices: [2] });
    await bobs.commit();
    await assertSucceeds(
      setDoc(doc(authed('alice'), path(`polls/anon/ballots/${first.ballotId}`)), { choices: [1] }),
    );
    await assertFails(
      setDoc(doc(authed('alice'), path(`polls/anon/ballots/${bobs.ballotId}`)), { choices: [1] }),
    );
    await assertFails(
      updateDoc(doc(authed('alice'), path('polls/anon/voters/p1')), { ballotId: 'x' }),
    );
  });

  it('shows the ballots after voting, after the end, and to admins', async () => {
    const ballots = (uid: string, pollId: string) =>
      getDocs(collection(authed(uid), path(`polls/${pollId}/ballots`)));
    await assertFails(ballots('alice', 'anon'));
    await vote('alice', 'anon', 'p1', { choices: [0] }).commit();
    await assertSucceeds(ballots('alice', 'anon'));
    await assertFails(ballots('bob', 'anon'));
    await assertSucceeds(ballots('admin', 'anon'));
    await assertSucceeds(ballots('dan', 'closed'));
  });

  it('keeps the voter marker to its owner, while admins can delete it', async () => {
    await vote('alice', 'anon', 'p1', { choices: [0] }).commit();
    await assertSucceeds(getDoc(doc(authed('alice'), path('polls/anon/voters/p1'))));
    await assertFails(getDoc(doc(authed('bob'), path('polls/anon/voters/p1'))));
    await assertFails(getDoc(doc(authed('admin'), path('polls/anon/voters/p1'))));
    await assertSucceeds(deleteDoc(doc(authed('admin'), path('polls/anon/voters/p1'))));
  });
});

function addBallot(db: ReturnType<typeof authed>, pollId: string, data: Record<string, unknown>) {
  return setDoc(doc(collection(db, path(`polls/${pollId}/ballots`))), data);
}
