import { readFileSync } from 'node:fs';

import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import {
  collection,
  doc,
  type Firestore,
  getDoc,
  getDocs,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { parseRoundResult } from '../../src/data/schemas/roundResult';
import { acceptPairPick } from '../../src/data/transactions/acceptPairPick';
import { adjustCoins } from '../../src/data/transactions/adjustCoins';
import {
  adjustCoinsMany,
  MAX_BULK_ADJUST_PLAYERS,
} from '../../src/data/transactions/adjustCoinsMany';
import { approvePlayer } from '../../src/data/transactions/approvePlayer';
import { bidReward } from '../../src/data/transactions/bidReward';
import { cancelPairPick } from '../../src/data/transactions/cancelPairPick';
import { cancelReservation } from '../../src/data/transactions/cancelReservation';
import { changeOwnPin } from '../../src/data/transactions/changeOwnPin';
import { claimPlayer } from '../../src/data/transactions/claimPlayer';
import { declinePairPick } from '../../src/data/transactions/declinePairPick';
import { initiatePairPick } from '../../src/data/transactions/initiatePairPick';
import { joinTurnus } from '../../src/data/transactions/joinTurnus';
import { leavePairTask } from '../../src/data/transactions/leavePairTask';
import { pickTaskNow } from '../../src/data/transactions/pickTaskNow';
import { releasePlayerDevices } from '../../src/data/transactions/releasePlayerDevices';
import { reserveTask } from '../../src/data/transactions/reserveTask';
import { resetGroupCode } from '../../src/data/transactions/resetGroupCode';
import { respondToInvite } from '../../src/data/transactions/respondToInvite';
import { revertAdjustment } from '../../src/data/transactions/revertAdjustment';
import { runRollover } from '../../src/data/transactions/runRollover';
import { setPlayerPin } from '../../src/data/transactions/setPlayerPin';
import { Day, PlayerId, RewardId, TaskId } from '../../src/domain/ids';
import type { RolloverInput } from '../../src/domain/rollover/types';
import type { ActiveTask, Player, Reward, Task } from '../../src/domain/types';

/**
 * Integration tests for the transactions layer (spec 15.10): the real transaction functions
 * run against the emulator with rules enabled, so these prove read -> domain -> write wires up
 * end to end. Reads for assertions bypass rules; the transactions themselves do not.
 */
const T = 'demo';
let env: RulesTestEnvironment;

const asDb = (uid: string): Firestore =>
  env.authenticatedContext(uid).firestore() as unknown as Firestore;

/** A single-language trilingual literal for the fixtures. */
const L = (cs: string): { cs: string; en: string; de: string } => ({ cs, en: '', de: '' });

const activeTaskFor = (taskId: string, name: string): ActiveTask => ({
  taskId: TaskId(taskId),
  name: L(name),
  description: L(''),
  difficulty: 1,
  coinReward: 150,
  partnerIds: [],
  partnerNames: [],
});

/** One member's side of a pair task: the same task, the other member as the single partner. */
const pairTaskWith = (taskId: string, partnerId: string, partnerName: string): ActiveTask => ({
  ...activeTaskFor(taskId, taskId),
  partnerIds: [PlayerId(partnerId)],
  partnerNames: [partnerName],
});

/** A pair reservation for day 2 under its initiator, as the fixtures seed it (rules disabled). */
const pairReservation = (
  initiator: string,
  taskId: string,
  invitee: string,
  responses: Record<string, string> = {},
): Record<string, unknown> => ({
  playerId: initiator,
  day: 2,
  taskId,
  taskName: L(taskId),
  minPlayers: 2,
  maxPlayers: 2,
  invitees: [invitee],
  responses,
  createdAt: Timestamp.now(),
});

const turnusSettings = {
  name: 'Demo',
  slug: 'demo',
  currentDay: 1,
  archived: false,
  startingCoins: 10,
  failPenalty: 75,
  allowNegativeBalance: true,
  maxActiveRewardsPerPlayer: 1,
  maxActivePunishesPerPlayer: 1,
  noPickPenalty: 100,
  dayLocked: false,
  nextDayCategories: ['c'],
  currentDayCategories: ['c'],
};

beforeAll(async () => {
  vi.stubGlobal('navigator', { onLine: true });
  env = await initializeTestEnvironment({
    projectId: 'demo-tabor',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

afterAll(async () => {
  await env.cleanup();
  vi.unstubAllGlobals();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const put = (suffix: string, data: Record<string, unknown>): Promise<void> =>
      setDoc(doc(db, `turnuses/${T}/${suffix}`), data);

    await setDoc(doc(db, `turnuses/${T}`), turnusSettings);
    await put('private/config', { playerCode: 'PLAY01', adminCode: 'ADMIN1' });
    await put('members/admin', { role: 'admin' });
    await put('members/alice', { role: 'player' });
    await put('members/dan', { role: 'player' });
    await put('members/eve', { role: 'player' });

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
    await put('players/p1', player({ name: 'A', activeTask: activeTaskFor('t1', 'Task 1') }));
    await put('players/p2', player({ name: 'B', activeTask: activeTaskFor('t2', 'Task 2') }));
    await put('players/free', player({ name: 'Free', coins: 0, needsPick: true }));
    await put('players/pending', player({ name: 'Pending', status: 'pending', coins: 0 }));
    // Recovery PINs — every claim (even the first) is verified against these.
    await put('players/free/private/auth', { recoveryPin: '1234' });
    await put('players/p1/private/auth', { recoveryPin: '1234' });
    await put('players/p2/private/auth', { recoveryPin: '1234' });
    await put('ownerIndex/alice', { playerId: 'p1' });

    const task = (over: Record<string, unknown>): Record<string, unknown> => ({
      name: L('T'),
      description: L(''),
      categories: [L('c')],
      difficulty: 1,
      minPlayers: 1,
      maxPlayers: 1,
      coinReward: 150,
      usedByPlayerIds: [],
      active: true,
      manualCoins: false,
      ...over,
    });
    await put('tasks/t1', task({ name: L('Task 1') }));
    await put('tasks/t2', task({ name: L('Task 2') }));
    await put('tasks/t3', task({ name: L('Task 3') }));

    const reward = (over: Record<string, unknown>): Record<string, unknown> => ({
      name: L('R'),
      description: L(''),
      categories: [L('c')],
      price: 40,
      form: 'reward',
      minTargets: 0,
      maxTargets: 0,
      exclusivePerDay: false,
      active: true,
      ...over,
    });
    await put('rewards/r1', reward({ name: L('Reward 1') }));
    await put('rewards/r2', reward({ name: L('Reward 2') }));
  });
});

const read = async (suffix: string): Promise<Record<string, unknown> | undefined> => {
  let data: Record<string, unknown> | undefined;
  await env.withSecurityRulesDisabled(async (ctx) => {
    const snap = await getDoc(doc(ctx.firestore(), `turnuses/${T}/${suffix}`));
    data = snap.data() as Record<string, unknown> | undefined;
  });
  return data;
};

const readTurnus = async (): Promise<Record<string, unknown> | undefined> => {
  let data: Record<string, unknown> | undefined;
  await env.withSecurityRulesDisabled(async (ctx) => {
    const snap = await getDoc(doc(ctx.firestore(), `turnuses/${T}`));
    data = snap.data() as Record<string, unknown> | undefined;
  });
  return data;
};

const readCollection = async (suffix: string): Promise<Record<string, unknown>[]> => {
  let rows: Record<string, unknown>[] = [];
  await env.withSecurityRulesDisabled(async (ctx) => {
    const snap = await getDocs(collection(ctx.firestore(), `turnuses/${T}/${suffix}`));
    rows = snap.docs.map((docSnap) => docSnap.data() as Record<string, unknown>);
  });
  return rows;
};

/** The notices in a player's inbox, each checked for its server stamp and shown without it. */
const noticesOf = async (playerId: string): Promise<Record<string, unknown>[]> =>
  (await readCollection(`players/${playerId}/notices`)).map(({ createdAt, ...rest }) => {
    expect(createdAt).toBeInstanceOf(Timestamp);
    return rest;
  });

/** What a notice about a pair holds, for the fixtures' round 1. */
const notice = (
  kind: string,
  round: string,
  from: string,
  fromName: string,
  taskId: string,
): Record<string, unknown> => ({
  kind,
  round,
  fromPlayerId: from,
  fromName,
  taskId,
  taskName: L(taskId),
  day: 1,
});

describe('joinTurnus', () => {
  it('joins with the correct player code and writes member + role', async () => {
    const result = await joinTurnus(asDb('newbie'), T, 'newbie', 'PLAY01');
    expect(result).toEqual({ ok: true, value: 'player' });
    expect((await read('roles/newbie'))?.role).toBe('player');
  });

  it('promotes to admin with the admin code', async () => {
    const result = await joinTurnus(asDb('boss'), T, 'boss', 'ADMIN1');
    expect(result).toEqual({ ok: true, value: 'admin' });
  });

  it('rejects a wrong code', async () => {
    const result = await joinTurnus(asDb('newbie'), T, 'newbie', 'NOPE99');
    expect(result).toEqual({ ok: false, error: { code: 'INVALID_CODE' } });
  });
});

describe('claimPlayer', () => {
  it('claims a character with the right PIN and writes the owner index', async () => {
    const result = await claimPlayer(asDb('dan'), T, 'free', 'dan', '1234');
    expect(result.ok).toBe(true);
    expect((await read('players/free'))?.ownerUids).toEqual(['dan']);
    expect((await read('ownerIndex/dan'))?.playerId).toBe('free');
  });

  it('refuses a wrong PIN, even on a free character', async () => {
    const result = await claimPlayer(asDb('eve'), T, 'free', 'eve', '9999');
    expect(result).toEqual({ ok: false, error: { code: 'PLAYER_ALREADY_CLAIMED' } });
    expect((await read('players/free'))?.ownerUids).toEqual([]);
  });

  it('releases the previous character when claiming a new one', async () => {
    await claimPlayer(asDb('dan'), T, 'free', 'dan', '1234');
    const result = await claimPlayer(asDb('dan'), T, 'p2', 'dan', '1234');
    expect(result.ok).toBe(true);
    expect((await read('players/p2'))?.ownerUids).toEqual(['dan']);
    expect((await read('players/free'))?.ownerUids).toEqual([]);
    expect((await read('ownerIndex/dan'))?.playerId).toBe('p2');
  });
});

describe('character access', () => {
  it('changes the own PIN only with the current one', async () => {
    await claimPlayer(asDb('dan'), T, 'free', 'dan', '1234');
    expect(await changeOwnPin(asDb('dan'), T, 'free', 'dan', '0000', '5678')).toEqual({
      ok: false,
      error: { code: 'WRONG_PIN' },
    });
    expect((await changeOwnPin(asDb('dan'), T, 'free', 'dan', '1234', '5678')).ok).toBe(true);
    expect((await read('players/free/private/auth'))?.recoveryPin).toBe('5678');
  });

  it('lets an admin set a PIN and release a character from all its devices', async () => {
    await claimPlayer(asDb('dan'), T, 'free', 'dan', '1234');
    await claimPlayer(asDb('eve'), T, 'free', 'eve', '1234');
    expect((await setPlayerPin(asDb('admin'), T, 'free', '4444')).ok).toBe(true);
    expect((await releasePlayerDevices(asDb('admin'), T, 'free', ['dan', 'eve'])).ok).toBe(true);
    expect((await read('players/free'))?.ownerUids).toEqual([]);
    expect(await read('ownerIndex/dan')).toBeUndefined();
    expect(await read('ownerIndex/eve')).toBeUndefined();
    expect((await claimPlayer(asDb('dan'), T, 'free', 'dan', '1234')).ok).toBe(false);
    expect((await claimPlayer(asDb('dan'), T, 'free', 'dan', '4444')).ok).toBe(true);
  });
});

describe('resetGroupCode', () => {
  it('moves the group to a new code and generation, keeping the admin in', async () => {
    expect((await resetGroupCode(asDb('admin'), T, 'admin', 'NEW001')).ok).toBe(true);
    expect((await readTurnus())?.memberEpoch).toBe(1);
    expect((await read('members/admin'))?.epoch).toBe(1);
    expect(await read('roles/admin')).toEqual({ role: 'admin', epoch: 1 });
    expect(await joinTurnus(asDb('alice'), T, 'alice', 'PLAY01')).toEqual({
      ok: false,
      error: { code: 'INVALID_CODE' },
    });
    expect(await joinTurnus(asDb('alice'), T, 'alice', 'NEW001')).toEqual({
      ok: true,
      value: 'player',
    });
    expect(await read('roles/alice')).toEqual({ role: 'player', epoch: 1 });
  });
});

describe('admin actions', () => {
  it('approves a pending player with starting coins', async () => {
    const result = await approvePlayer(asDb('admin'), T, 'pending');
    expect(result.ok).toBe(true);
    const player = await read('players/pending');
    expect(player?.status).toBe('approved');
    expect(player?.coins).toBe(10);
    expect(player?.needsPick).toBe(true);
  });
});

describe('reserveTask', () => {
  it('creates a reservation for tomorrow and bumps the interest count', async () => {
    const result = await reserveTask(asDb('alice'), T, 'p1', 't3');
    expect(result.ok).toBe(true);
    const reservation = await read('reservations/p1');
    expect(reservation?.taskId).toBe('t3');
    expect(reservation?.day).toBe(2);
    const counts = await read('reservationCounts/2');
    expect((counts?.counts as Record<string, number>).t3).toBe(1);
  });
});

describe('respondToInvite', () => {
  // p1 (owned by alice) is already doing task t1; an invite to t1 must not let them join it again.
  const inviteP1ToTask1 = (): Promise<void> =>
    env.withSecurityRulesDisabled((ctx) =>
      setDoc(doc(ctx.firestore(), `turnuses/${T}/reservations/p2`), {
        playerId: 'p2',
        day: 2,
        taskId: 't1',
        taskName: L('Task 1'),
        minPlayers: 2,
        maxPlayers: 2,
        invitees: ['p1'],
        responses: {},
        createdAt: Timestamp.now(),
      }),
    );

  it('refuses to accept an invite to a task the invitee is already doing', async () => {
    await inviteP1ToTask1();
    const result = await respondToInvite(asDb('alice'), T, 'p2', PlayerId('p1'), true);
    expect(result).toEqual({ ok: false, error: { code: 'TASK_ALREADY_USED_BY_PLAYER' } });
    expect((await read('reservations/p2'))?.responses).toEqual({});
  });

  it('still lets the invitee decline that invite', async () => {
    await inviteP1ToTask1();
    const result = await respondToInvite(asDb('alice'), T, 'p2', PlayerId('p1'), false);
    expect(result.ok).toBe(true);
    expect((await read('reservations/p2'))?.responses).toEqual({ p1: 'declined' });
  });

  // Accepting a second pair must break the first: p1 has already accepted free's pair on t3; when p1
  // accepts p2's pair on t2, free's pair is cancelled for both of its members — a pair is done
  // together or not at all — so p1 is never committed to two pairs at once (spec 7).
  it('cancels every other accepted pair when the invitee accepts a new one', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const put = (suffix: string, data: Record<string, unknown>): Promise<void> =>
        setDoc(doc(db, `turnuses/${T}/${suffix}`), data);
      await put('reservations/free', pairReservation('free', 't3', 'p1', { p1: 'accepted' }));
      await put('reservations/p2', pairReservation('p2', 't2', 'p1'));
      await put('reservationCounts/2', {
        counts: { t3: 1, t2: 1 },
        players: { free: true, p1: true, p2: true },
      });
    });

    const result = await respondToInvite(asDb('alice'), T, 'p2', PlayerId('p1'), true, [
      PlayerId('free'),
    ]);
    expect(result.ok).toBe(true);
    expect((await read('reservations/p2'))?.responses).toEqual({ p1: 'accepted' });
    expect(await read('reservations/free')).toBeUndefined();
    const counts = await read('reservationCounts/2');
    expect(counts?.counts).toMatchObject({ t3: 0, t2: 1 });
    expect(counts?.players).toMatchObject({ free: false, p1: true, p2: true });
    expect(await noticesOf('free')).toEqual([notice('pairCancelled', 'next', 'p1', 'A', 't3')]);
    expect(await noticesOf('p2')).toEqual([]);
  });
});

describe('a pair is cancelled for both', () => {
  // p1 (alice) accepted p2's pair on t2 for the next round.
  const seedAcceptedPair = (): Promise<void> =>
    env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(
        doc(db, `turnuses/${T}/reservations/p2`),
        pairReservation('p2', 't2', 'p1', { p1: 'accepted' }),
      );
      await setDoc(doc(db, `turnuses/${T}/reservationCounts/2`), {
        counts: { t2: 1 },
        players: { p1: true, p2: true },
      });
    });

  it('lets the accepted partner cancel the pair reservation for both members', async () => {
    await seedAcceptedPair();
    const result = await cancelReservation(asDb('alice'), T, 'p2', PlayerId('p1'));
    expect(result.ok).toBe(true);
    expect(await read('reservations/p2')).toBeUndefined();
    const counts = await read('reservationCounts/2');
    expect(counts?.counts).toMatchObject({ t2: 0 });
    expect(counts?.players).toMatchObject({ p1: false, p2: false });
    expect(await noticesOf('p2')).toEqual([notice('pairCancelled', 'next', 'p1', 'A', 't2')]);
  });

  it('tells a pending invitee when the initiator withdraws the invite', async () => {
    await env.withSecurityRulesDisabled((ctx) =>
      setDoc(
        doc(ctx.firestore(), `turnuses/${T}/reservations/p1`),
        pairReservation('p1', 't2', 'p2'),
      ),
    );
    const result = await cancelReservation(asDb('alice'), T, 'p1', PlayerId('p1'));
    expect(result.ok).toBe(true);
    expect(await noticesOf('p2')).toEqual([notice('inviteWithdrawn', 'next', 'p1', 'A', 't2')]);
  });

  it('refuses an invitee who has not accepted', async () => {
    await env.withSecurityRulesDisabled((ctx) =>
      setDoc(
        doc(ctx.firestore(), `turnuses/${T}/reservations/p2`),
        pairReservation('p2', 't2', 'p1'),
      ),
    );
    const result = await cancelReservation(asDb('alice'), T, 'p2', PlayerId('p1'));
    expect(result).toEqual({ ok: false, error: { code: 'NOT_RESERVATION_MEMBER' } });
    expect(await read('reservations/p2')).toBeDefined();
  });

  it('cancels the pair for both when the partner reserves something else', async () => {
    await seedAcceptedPair();
    const result = await reserveTask(asDb('alice'), T, 'p1', 't3', [], [PlayerId('p2')]);
    expect(result.ok).toBe(true);
    expect(await read('reservations/p2')).toBeUndefined();
    expect((await read('reservations/p1'))?.taskId).toBe('t3');
    const counts = await read('reservationCounts/2');
    expect(counts?.counts).toMatchObject({ t2: 0, t3: 1 });
    expect(counts?.players).toMatchObject({ p1: true, p2: false });
    expect(await noticesOf('p2')).toEqual([notice('pairCancelled', 'next', 'p1', 'A', 't2')]);
  });

  it('takes the pair from the partner when the initiator replaces it', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(
        doc(db, `turnuses/${T}/reservations/p1`),
        pairReservation('p1', 't2', 'p2', { p2: 'accepted' }),
      );
      await setDoc(doc(db, `turnuses/${T}/reservationCounts/2`), {
        counts: { t2: 1 },
        players: { p1: true, p2: true },
      });
    });
    const result = await reserveTask(asDb('alice'), T, 'p1', 't3');
    expect(result.ok).toBe(true);
    expect((await read('reservations/p1'))?.invitees).toEqual([]);
    const counts = await read('reservationCounts/2');
    expect(counts?.counts).toMatchObject({ t2: 0, t3: 1 });
    expect(counts?.players).toMatchObject({ p1: true, p2: false });
    expect(await noticesOf('p2')).toEqual([notice('pairCancelled', 'next', 'p1', 'A', 't2')]);
  });

  // p1 (alice) and p2 do pair task tp together in the current round.
  const seedPairToday = (): Promise<void> =>
    env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const pairTask = {
        name: L('Pair'),
        description: L(''),
        categories: [L('c')],
        difficulty: 1,
        minPlayers: 2,
        maxPlayers: 2,
        coinReward: 150,
        usedByPlayerIds: [],
        active: true,
        manualCoins: false,
      };
      await setDoc(doc(db, `turnuses/${T}/tasks/tp`), pairTask);
      await setDoc(doc(db, `turnuses/${T}/tasks/tq`), pairTask);
      await setDoc(
        doc(db, `turnuses/${T}/players/p1`),
        { activeTask: pairTaskWith('tp', 'p2', 'B') },
        { merge: true },
      );
      await setDoc(
        doc(db, `turnuses/${T}/players/p2`),
        { activeTask: pairTaskWith('tp', 'p1', 'A') },
        { merge: true },
      );
    });

  it('releases the partner when a member switches away from their pair task', async () => {
    await seedPairToday();
    const result = await pickTaskNow(asDb('alice'), T, 'p1', 't3');
    expect(result.ok).toBe(true);
    expect((await read('players/p1'))?.activeTask).toMatchObject({ taskId: 't3' });
    expect((await read('players/p2'))?.activeTask).toBeNull();
    expect((await read('players/p2'))?.needsPick).toBe(true);
    expect(await noticesOf('p2')).toEqual([notice('partnerLeft', 'current', 'p1', 'A', 'tp')]);
  });

  it('releases the old partner when a member joins another same-round pair', async () => {
    await seedPairToday();
    await env.withSecurityRulesDisabled((ctx) =>
      setDoc(doc(ctx.firestore(), `turnuses/${T}/taskClaims/1_tq`), {
        day: 1,
        taskId: 'tq',
        playerId: 'free',
        invitee: 'p1',
        accepted: false,
        createdAt: Timestamp.now(),
      }),
    );
    const result = await acceptPairPick(asDb('alice'), T, 'tq', PlayerId('p1'));
    expect(result.ok).toBe(true);
    expect((await read('players/p1'))?.activeTask).toMatchObject({
      taskId: 'tq',
      partnerIds: ['free'],
    });
    expect((await read('players/free'))?.activeTask).toMatchObject({
      taskId: 'tq',
      partnerIds: ['p1'],
    });
    expect((await read('players/p2'))?.activeTask).toBeNull();
    expect(await noticesOf('p2')).toEqual([notice('partnerLeft', 'current', 'p1', 'A', 'tp')]);
  });

  // The invitee's acceptance moves the initiator off their old pair, so it is the invitee's commit
  // that tells the initiator's old partner, in the initiator's name.
  it('tells the old partner of an initiator whom the acceptance moves', async () => {
    await seedPairToday();
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const merge = (suffix: string, data: Record<string, unknown>): Promise<void> =>
        setDoc(doc(db, `turnuses/${T}/${suffix}`), data, { merge: true });
      await merge('players/p1', { activeTask: null, needsPick: true });
      await merge('players/free', { activeTask: pairTaskWith('tp', 'p2', 'B'), needsPick: false });
      await merge('players/p2', { activeTask: pairTaskWith('tp', 'free', 'Free') });
      await merge('taskClaims/1_tq', {
        day: 1,
        taskId: 'tq',
        playerId: 'free',
        invitee: 'p1',
        accepted: false,
        createdAt: Timestamp.now(),
      });
    });
    const result = await acceptPairPick(asDb('alice'), T, 'tq', PlayerId('p1'));
    expect(result.ok).toBe(true);
    expect((await read('players/p2'))?.activeTask).toBeNull();
    expect(await noticesOf('p2')).toEqual([notice('partnerLeft', 'current', 'free', 'Free', 'tp')]);
  });

  it('lets a member call off the pair task for both, and tells the partner', async () => {
    await seedPairToday();
    await env.withSecurityRulesDisabled((ctx) =>
      setDoc(doc(ctx.firestore(), `turnuses/${T}/taskClaims/1_tp`), {
        day: 1,
        taskId: 'tp',
        playerId: 'p2',
        invitee: 'p1',
        accepted: true,
        createdAt: Timestamp.now(),
      }),
    );
    const result = await leavePairTask(asDb('alice'), T, PlayerId('p1'));
    expect(result.ok).toBe(true);
    for (const id of ['p1', 'p2']) {
      expect(await read(`players/${id}`)).toMatchObject({ activeTask: null, needsPick: true });
    }
    expect(await read('taskClaims/1_tp')).toBeUndefined();
    expect(await noticesOf('p2')).toEqual([notice('partnerLeft', 'current', 'p1', 'A', 'tp')]);
  });

  it('refuses to call off the pair task while switching is off', async () => {
    await seedPairToday();
    await env.withSecurityRulesDisabled((ctx) =>
      setDoc(doc(ctx.firestore(), `turnuses/${T}`), { allowTaskSwitch: false }, { merge: true }),
    );
    const result = await leavePairTask(asDb('alice'), T, PlayerId('p1'));
    expect(result).toEqual({ ok: false, error: { code: 'TASK_SWITCH_DISABLED' } });
    expect((await read('players/p2'))?.activeTask).toMatchObject({ taskId: 'tp' });
  });

  it('tells the invitee when the initiator withdraws a same-round pick', async () => {
    await env.withSecurityRulesDisabled((ctx) =>
      setDoc(doc(ctx.firestore(), `turnuses/${T}/taskClaims/1_t3`), {
        day: 1,
        taskId: 't3',
        playerId: 'p1',
        invitee: 'p2',
        accepted: false,
        createdAt: Timestamp.now(),
      }),
    );
    const result = await cancelPairPick(asDb('alice'), T, 't3', 1, PlayerId('p1'));
    expect(result.ok).toBe(true);
    expect(await read('taskClaims/1_t3')).toBeUndefined();
    expect(await noticesOf('p2')).toEqual([
      { ...notice('inviteWithdrawn', 'current', 'p1', 'A', 't3'), taskName: L('Task 3') },
    ]);
  });
});

describe('switching tasks mid-round', () => {
  const pairTaskDoc = {
    name: L('Pair'),
    description: L(''),
    categories: [L('c')],
    difficulty: 1,
    minPlayers: 2,
    maxPlayers: 2,
    coinReward: 150,
    usedByPlayerIds: [],
    active: true,
    manualCoins: false,
  };
  // Merges into a turnus doc (`''` is the turnus itself), bypassing the rules.
  const seed = (suffix: string, data: Record<string, unknown>): Promise<void> =>
    env.withSecurityRulesDisabled((ctx) =>
      setDoc(
        doc(ctx.firestore(), suffix === '' ? `turnuses/${T}` : `turnuses/${T}/${suffix}`),
        data,
        { merge: true },
      ),
    );
  // free (owned by dan) invites p1 (alice) to pair task tq for the current round.
  const seedPairInvite = async (): Promise<void> => {
    await seed('tasks/tq', pairTaskDoc);
    await seed('taskClaims/1_tq', {
      day: 1,
      taskId: 'tq',
      playerId: 'free',
      invitee: 'p1',
      accepted: false,
      createdAt: Timestamp.now(),
    });
  };

  it('refuses to swap a held task when the turnus turns switching off', async () => {
    await seed('', { allowTaskSwitch: false });
    const result = await pickTaskNow(asDb('alice'), T, 'p1', 't3');
    expect(result).toEqual({ ok: false, error: { code: 'TASK_SWITCH_DISABLED' } });
    expect((await read('players/p1'))?.activeTask).toMatchObject({ taskId: 't1' });
  });

  it('still lets a player without a task take one when switching is off', async () => {
    await seed('', { allowTaskSwitch: false });
    await seed('ownerIndex/dan', { playerId: 'free' });
    const result = await pickTaskNow(asDb('dan'), T, 'free', 't3');
    expect(result.ok).toBe(true);
    expect((await read('players/free'))?.activeTask).toMatchObject({ taskId: 't3' });
  });

  it('refuses to join a same-round pair over a held task when switching is off', async () => {
    await seed('', { allowTaskSwitch: false });
    await seedPairInvite();
    const result = await acceptPairPick(asDb('alice'), T, 'tq', PlayerId('p1'));
    expect(result).toEqual({ ok: false, error: { code: 'TASK_SWITCH_DISABLED' } });
    expect((await read('taskClaims/1_tq'))?.accepted).toBe(false);
  });

  // free took solo t3 first-come, then invited p1 to tq; accepting moves free off t3, so its claim
  // must go too — otherwise t3 stays locked for everyone although nobody holds it any more.
  it("releases the initiator's old claim when their same-round pair is accepted", async () => {
    await seedPairInvite();
    await seed('players/free', { activeTask: activeTaskFor('t3', 'Task 3'), needsPick: false });
    await seed('taskClaims/1_t3', {
      day: 1,
      taskId: 't3',
      playerId: 'free',
      createdAt: Timestamp.now(),
    });
    const result = await acceptPairPick(asDb('alice'), T, 'tq', PlayerId('p1'));
    expect(result.ok).toBe(true);
    expect((await read('players/free'))?.activeTask).toMatchObject({ taskId: 'tq' });
    expect(await read('taskClaims/1_t3')).toBeUndefined();
  });

  // Declining keeps the claim, so the initiator sees the answer, but the task is free again at once.
  it('keeps a declined same-round invite visible and frees its task', async () => {
    await seedPairInvite();
    expect((await declinePairPick(asDb('alice'), T, 'tq', 1)).ok).toBe(true);
    expect(await read('taskClaims/1_tq')).toMatchObject({
      playerId: 'free',
      invitee: 'p1',
      declined: true,
    });
    expect((await acceptPairPick(asDb('alice'), T, 'tq', PlayerId('p1'))).ok).toBe(false);

    const result = await initiatePairPick(asDb('alice'), T, 'p1', 'tq', PlayerId('p2'));
    expect(result.ok).toBe(true);
    const claim = await read('taskClaims/1_tq');
    expect(claim).toMatchObject({ playerId: 'p1', invitee: 'p2', accepted: false });
    expect(claim?.declined).toBeUndefined();
  });
});

describe('bidReward', () => {
  it('places a sealed bid for the current day and bumps the interest count', async () => {
    const result = await bidReward(asDb('alice'), T, 'p1', 'r1', 70);
    expect(result.ok).toBe(true);
    const bid = await read('rewardBids/p1_r1');
    expect(bid?.playerId).toBe('p1');
    expect(bid?.rewardId).toBe('r1');
    expect(bid?.amount).toBe(70);
    const counts = await read('rewardBidCounts/1');
    expect((counts?.counts as Record<string, number>).r1).toBe(1);
  });

  it('lets a player hold a separate bid on each reward', async () => {
    expect((await bidReward(asDb('alice'), T, 'p1', 'r1', 70)).ok).toBe(true);
    expect((await bidReward(asDb('alice'), T, 'p1', 'r2', 50)).ok).toBe(true);
    expect((await read('rewardBids/p1_r1'))?.amount).toBe(70);
    expect((await read('rewardBids/p1_r2'))?.amount).toBe(50);
    const counts = (await read('rewardBidCounts/1'))?.counts as Record<string, number>;
    expect(counts.r1).toBe(1);
    expect(counts.r2).toBe(1);
  });

  it('refuses a bid below the reward price', async () => {
    const result = await bidReward(asDb('alice'), T, 'p1', 'r1', 10);
    expect(result).toEqual({ ok: false, error: { code: 'BID_BELOW_MINIMUM', min: 40 } });
    expect(await read('rewardBids/p1_r1')).toBeUndefined();
  });
});

describe('runRollover', () => {
  const player = (id: string, activeTask: ActiveTask): Player => ({
    id: PlayerId(id),
    name: id,
    coins: 100,
    status: 'approved',
    ownerUids: [],
    needsPick: false,
    activeTask,
  });
  const task = (id: string): Task => ({
    id: TaskId(id),
    name: L(id),
    description: L(''),
    categories: [L('c')],
    difficulty: 1,
    minPlayers: 1,
    maxPlayers: 1,
    coinReward: 150,
    usedByPlayerIds: [],
    active: true,
    origin: 'group',
    sourceId: null,
    sourceVersion: null,
    modified: false,
    proposedBy: null,
  });
  const input = (): RolloverInput => ({
    turnus: {
      currentDay: Day(1),
      startingCoins: 10,
      failPenalty: 75,
      allowNegativeBalance: true,
      maxActiveRewardsPerPlayer: 1,
      maxActivePunishesPerPlayer: 1,
      noPickPenalty: 100,
      nextDayCategories: [],
      currentDayCategories: ['c'],
      dayLocked: false,
      allowTaskSwitch: true,
    },
    players: [
      player('p1', activeTaskFor('t1', 'Task 1')),
      player('p2', activeTaskFor('t2', 'Task 2')),
    ],
    tasks: [task('t1'), task('t2')],
    reservations: [],
    rewards: [],
    rewardBids: [],
    completedPlayerIds: new Set([PlayerId('p1')]),
  });
  const auctionReward: Reward = {
    id: RewardId('r1'),
    name: L('Reward 1'),
    description: L(''),
    categories: [L('c')],
    price: 40,
    form: 'reward',
    minTargets: 0,
    maxTargets: 0,
    exclusivePerDay: false,
    active: true,
    origin: 'group',
    sourceId: null,
    sourceVersion: null,
    modified: false,
    proposedBy: null,
  };

  it('settles the day and advances the round', async () => {
    const rolled = await runRollover(asDb('admin'), T, input());
    expect(rolled.ok).toBe(true);

    expect((await read('players/p1'))?.coins).toBe(250); // completed: +150
    expect((await read('players/p2'))?.coins).toBe(25); // failed: -75
    expect((await read('players/p1'))?.activeTask).toBeNull();
    expect((await read('players/p1'))?.needsPick).toBe(true);
    expect((await readTurnus())?.currentDay).toBe(2);
    // Coin history: p1's completed task is recorded (spec 9.1).
    const p1Ledger = await readCollection('players/p1/ledger');
    expect(p1Ledger).toHaveLength(1);
    expect(p1Ledger[0]).toMatchObject({ kind: 'task', outcome: 'completed', delta: 150, day: 1 });
  });

  it("stores each player's account of the round, readable back as the app reads it", async () => {
    const rolled = await runRollover(asDb('admin'), T, input());
    expect(rolled.ok).toBe(true);

    const stored = await read('players/p2/roundResults/1');
    expect(stored).toMatchObject({
      playerId: 'p2',
      day: 1,
      coinsBefore: 100,
      coinsAfterSettlement: 25,
      coinsAfter: 25,
      task: { outcome: 'failed', taskName: L('t2'), delta: -75, nominal: -75 },
      reservation: null,
      lapsedInvites: [],
      bids: [],
      targetedBy: [],
    });
    const parsed = parseRoundResult('1', stored ?? {});
    expect(parsed?.task.outcome).toBe('failed');
    expect(typeof parsed?.createdAt).toBe('number');
    expect(await read('players/p1/roundResults/1')).toMatchObject({ coinsAfter: 250 });
  });

  it('resolves the reward auction: charges the winner and consumes the bid', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), `turnuses/${T}/rewardBids/p1_r1`), {
        playerId: 'p1',
        day: 1,
        rewardId: 'r1',
        amount: 60,
        createdAt: Timestamp.fromMillis(1000),
      });
    });
    const auctionInput: RolloverInput = {
      ...input(),
      rewards: [auctionReward],
      rewardBids: [
        {
          playerId: PlayerId('p1'),
          day: Day(1),
          rewardId: RewardId('r1'),
          amount: 60,
          targetIds: [],
          createdAt: 1000,
        },
      ],
    };

    const rolled = await runRollover(asDb('admin'), T, auctionInput);
    expect(rolled.ok).toBe(true);
    // p1 completes t1 (+150 => 250), then wins r1 (−60 => 190).
    expect((await read('players/p1'))?.coins).toBe(190);
    expect(await read('rewardBids/p1_r1')).toBeUndefined();
    // The win is recorded as an owned-reward purchase (id = `${day}_${rewardId}`).
    const purchase = await read('purchases/1_r1');
    expect(purchase?.buyerId).toBe('p1');
    expect(purchase?.price).toBe(60);
    expect(purchase?.form).toBe('reward');
    // Coin history records both the settled task and the won reward for p1 (spec 9.1).
    const p1Ledger = await readCollection('players/p1/ledger');
    expect(p1Ledger.some((entry) => entry.kind === 'task' && entry.delta === 150)).toBe(true);
    expect(p1Ledger.some((entry) => entry.kind === 'reward' && entry.delta === -60)).toBe(true);
    // The round result keeps the won bid after the bid itself is gone.
    expect((await read('players/p1/roundResults/1'))?.bids).toEqual([
      {
        outcome: 'won',
        rewardName: L('Reward 1'),
        description: L(''),
        form: 'reward',
        amount: 60,
        targetNames: [],
        droppedTargetNames: [],
      },
    ]);
  });
});

describe('adjustCoins', () => {
  it('applies a manual change and records it with the note in the ledger', async () => {
    const result = await adjustCoins(asDb('admin'), T, 'p1', -30, 'Raketa');
    expect(result.ok).toBe(true);
    expect((await read('players/p1'))?.coins).toBe(70); // 100 − 30
    const ledger = await readCollection('players/p1/ledger');
    expect(ledger).toHaveLength(1);
    expect(ledger[0]).toMatchObject({ kind: 'adjust', delta: -30, note: 'Raketa', day: 1 });
  });

  it('writes no ledger entry when the change nets to zero', async () => {
    await adjustCoins(asDb('admin'), T, 'p1', 0, 'noop');
    expect(await readCollection('players/p1/ledger')).toEqual([]);
  });
});

/** Changes the group or a player behind the rules' back, as if something else had happened. */
const poke = (suffix: string, data: Record<string, unknown>): Promise<void> =>
  env.withSecurityRulesDisabled((ctx) =>
    updateDoc(
      doc(ctx.firestore(), suffix === '' ? `turnuses/${T}` : `turnuses/${T}/${suffix}`),
      data,
    ),
  );

/** A player's history, each entry with its id (in id order, not by time). */
const ledgerOf = async (
  playerId: string,
): Promise<({ id: string } & Record<string, unknown>)[]> => {
  let rows: ({ id: string } & Record<string, unknown>)[] = [];
  await env.withSecurityRulesDisabled(async (ctx) => {
    const snap = await getDocs(
      collection(ctx.firestore(), `turnuses/${T}/players/${playerId}/ledger`),
    );
    rows = snap.docs.map((entry) => ({ id: entry.id, ...entry.data() }));
  });
  return rows;
};

describe('adjustCoinsMany', () => {
  it('gives every chosen player the change and an entry of their own', async () => {
    const result = await adjustCoinsMany(asDb('admin'), T, ['p1', 'p2'], 40, 'Úklid');
    expect(result.ok).toBe(true);
    expect((await read('players/p1'))?.coins).toBe(140);
    expect((await read('players/p2'))?.coins).toBe(140);
    expect((await read('players/free'))?.coins).toBe(0); // not chosen
    for (const id of ['p1', 'p2']) {
      expect(await ledgerOf(id)).toEqual([
        expect.objectContaining({ kind: 'adjust', delta: 40, note: 'Úklid', day: 1 }),
      ]);
    }
  });

  it('floors each player on their own balance', async () => {
    await poke('', { allowNegativeBalance: false });
    await poke('players/p2', { coins: 20 });
    await adjustCoinsMany(asDb('admin'), T, ['p1', 'p2', 'free'], -30, 'Pokuta');
    expect((await read('players/p1'))?.coins).toBe(70);
    expect((await read('players/p2'))?.coins).toBe(0);
    expect((await read('players/free'))?.coins).toBe(0);
    expect(await ledgerOf('p1')).toEqual([expect.objectContaining({ delta: -30 })]);
    expect(await ledgerOf('p2')).toEqual([expect.objectContaining({ delta: -20 })]);
    // Already at zero: nothing moved, so nothing is recorded.
    expect(await ledgerOf('free')).toEqual([]);
  });

  it('refuses more players than one transaction can write, touching nobody', async () => {
    const ids = Array.from({ length: MAX_BULK_ADJUST_PLAYERS + 1 }, (_, i) => `x${i}`);
    const result = await adjustCoinsMany(asDb('admin'), T, ['p1', ...ids], 10, 'Bonus');
    expect(result).toEqual({
      ok: false,
      error: { code: 'TOO_MANY_PLAYERS', max: MAX_BULK_ADJUST_PLAYERS },
    });
    expect((await read('players/p1'))?.coins).toBe(100);
  });

  it('is a transaction only an organizer may run', async () => {
    await expect(adjustCoinsMany(asDb('alice'), T, ['p1'], 40, 'Úklid')).rejects.toThrow();
    expect((await read('players/p1'))?.coins).toBe(100);
  });
});

/** The id of the one entry a player's history holds. */
const onlyEntryId = async (playerId: string): Promise<string> => {
  const ledger = await ledgerOf(playerId);
  expect(ledger).toHaveLength(1);
  return ledger[0]?.id ?? '';
};

describe('revertAdjustment', () => {
  it('writes the opposite change and links the two entries, deleting nothing', async () => {
    await adjustCoins(asDb('admin'), T, 'p1', 40, 'Bonus');
    const bonusId = await onlyEntryId('p1');
    const result = await revertAdjustment(asDb('admin'), T, 'p1', bonusId, 'Vráceno: Bonus');
    expect(result.ok).toBe(true);
    expect((await read('players/p1'))?.coins).toBe(100);

    const ledger = await ledgerOf('p1');
    expect(ledger).toHaveLength(2);
    const undo = ledger.find((entry) => entry.id !== bonusId);
    expect(undo).toMatchObject({
      kind: 'adjust',
      delta: -40,
      note: 'Vráceno: Bonus',
      revertsId: bonusId,
    });
    expect(ledger.find((entry) => entry.id === bonusId)).toMatchObject({
      delta: 40,
      revertedBy: undo?.id,
    });
  });

  it('takes back only what is left when the player spent it and the group stops at zero', async () => {
    await poke('', { allowNegativeBalance: false });
    await adjustCoins(asDb('admin'), T, 'p1', 50, 'Bonus');
    const bonusId = await onlyEntryId('p1');
    await poke('players/p1', { coins: 20 }); // spent since
    const result = await revertAdjustment(asDb('admin'), T, 'p1', bonusId, 'Vráceno: Bonus');
    expect(result.ok).toBe(true);
    expect((await read('players/p1'))?.coins).toBe(0);
    const undo = (await ledgerOf('p1')).find((entry) => entry.id !== bonusId);
    expect(undo).toMatchObject({ delta: -20, revertsId: bonusId });
  });

  it('refuses a second undo and undoing the undo, changing nothing', async () => {
    await adjustCoins(asDb('admin'), T, 'p1', 40, 'Bonus');
    const bonusId = await onlyEntryId('p1');
    await revertAdjustment(asDb('admin'), T, 'p1', bonusId, 'Vráceno: Bonus');
    const undoId = (await ledgerOf('p1')).find((entry) => entry.id !== bonusId)?.id ?? '';

    expect(await revertAdjustment(asDb('admin'), T, 'p1', bonusId, 'again')).toEqual({
      ok: false,
      error: { code: 'ADJUSTMENT_ALREADY_REVERTED' },
    });
    expect(await revertAdjustment(asDb('admin'), T, 'p1', undoId, 'again')).toEqual({
      ok: false,
      error: { code: 'ADJUSTMENT_IS_REVERT' },
    });
    expect((await read('players/p1'))?.coins).toBe(100);
    expect(await ledgerOf('p1')).toHaveLength(2);
  });

  it('refuses an entry that is no adjustment', async () => {
    expect(await revertAdjustment(asDb('admin'), T, 'p1', 'missing', 'x')).toEqual({
      ok: false,
      error: { code: 'NOT_AN_ADJUSTMENT' },
    });
  });
});
