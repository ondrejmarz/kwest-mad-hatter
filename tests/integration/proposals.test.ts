import { readFileSync } from 'node:fs';

import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import {
  collection,
  doc,
  type Firestore,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { RewardFields, TaskFields } from '../../src/data/catalogAdmin';
import { deleteGroupTask, deletePlayer } from '../../src/data/deletions';
import { proposeToLibrary, rejectLibraryProposal } from '../../src/data/libraryProposals';
import { submitProposal, withdrawProposal } from '../../src/data/proposals';
import { parseLibraryProposal } from '../../src/data/schemas/proposal';
import { approveLibraryProposal } from '../../src/data/transactions/approveLibraryProposal';
import {
  approveRewardProposal,
  approveTaskProposal,
  rejectProposal,
} from '../../src/data/transactions/decideProposal';
import { PlayerId } from '../../src/domain/ids';
import type { LibraryProposal } from '../../src/domain/libraryProposal';
import type { ProposalDraft } from '../../src/domain/proposal';

/**
 * Proposals (spec 5) against the emulator with the rules on: a player proposes, an organizer
 * approves (paying the author when the group does) or turns it down, and an organizer's own item
 * goes to the library, where the app owner adds it. Reads for assertions bypass the rules.
 */
const T = 'demo';
const P1 = PlayerId('p1');
let env: RulesTestEnvironment;

const asDb = (uid: string): Firestore =>
  env.authenticatedContext(uid).firestore() as unknown as Firestore;

const read = async (docPath: string): Promise<Record<string, unknown> | undefined> => {
  let data: Record<string, unknown> | undefined;
  await env.withSecurityRulesDisabled(async (ctx) => {
    const snap = await getDoc(doc(ctx.firestore(), docPath));
    data = snap.data() as Record<string, unknown> | undefined;
  });
  return data;
};

const readAll = async (colPath: string): Promise<Record<string, unknown>[]> => {
  let found: Record<string, unknown>[] = [];
  await env.withSecurityRulesDisabled(async (ctx) => {
    const snap = await getDocs(collection(ctx.firestore(), colPath));
    found = snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
  });
  return found;
};

const setProposalReward = (coins: number): Promise<void> =>
  env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), `turnuses/${T}`), { proposalReward: coins });
  });

const text = (cs: string) => ({ cs, en: '', de: '' });

const taskDraft: ProposalDraft = {
  kind: 'task',
  name: text('Zpívat u snídaně'),
  description: text('Celou písničku.'),
  categories: [],
  difficulty: 2,
  minPlayers: 1,
  maxPlayers: 1,
};

const taskFields: TaskFields = {
  name: { cs: 'Zpívat u snídaně', en: 'Sing at breakfast', de: '' },
  description: text('Celou písničku.'),
  categories: [],
  difficulty: 2,
  minPlayers: 1,
  maxPlayers: 1,
  coinReward: 120,
  manualCoins: false,
  active: true,
};

const rewardFields: RewardFields = {
  name: text('Dřepy pro všechny'),
  description: text(''),
  categories: [],
  price: 300,
  form: 'punish_all',
  minTargets: 0,
  maxTargets: 0,
  exclusivePerDay: true,
  active: true,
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
    const put = (path: string, data: Record<string, unknown>): Promise<void> =>
      setDoc(doc(db, path), data);
    await put('owners/boss', {});
    await put(`turnuses/${T}`, {
      name: 'Demo',
      slug: T,
      archived: false,
      currentDay: 3,
      dayLocked: false,
      memberEpoch: 0,
      startingCoins: 50,
      failPenalty: 20,
      noPickPenalty: 10,
      allowNegativeBalance: false,
      maxActiveRewardsPerPlayer: 2,
      maxActivePunishesPerPlayer: 1,
      publicProfiles: false,
      allowTaskSwitch: true,
      proposalReward: 0,
      nextDayCategories: [],
      currentDayCategories: [],
    });
    for (const [uid, role] of [
      ['admin', 'admin'],
      ['alice', 'player'],
    ] as const) {
      await put(`turnuses/${T}/members/${uid}`, { role, epoch: 0 });
      await put(`turnuses/${T}/roles/${uid}`, { role, epoch: 0 });
    }
    await put(`turnuses/${T}/players/p1`, {
      name: 'Alice',
      coins: 100,
      status: 'approved',
      ownerUids: ['alice'],
      needsPick: false,
      activeTask: null,
    });
    await put(`turnuses/${T}/ownerIndex/alice`, { playerId: 'p1' });
    await put(`turnuses/${T}/tasks/own`, {
      ...taskFields,
      name: text('Vlastní'),
      usedByPlayerIds: [],
      origin: 'group',
      sourceId: null,
      sourceVersion: null,
      modified: false,
      proposedBy: { playerId: 'p1', playerName: 'Alice' },
    });
  });
});

describe("a player's proposal", () => {
  it('becomes the group task the organizer settled on, and the author hears of it', async () => {
    expect(await submitProposal(asDb('alice'), T, P1, 'Alice', 0, taskDraft)).toEqual({
      ok: true,
      value: undefined,
    });
    const approved = await approveTaskProposal(asDb('admin'), T, 'p1_0', taskFields);
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;

    expect(await read(`turnuses/${T}/tasks/${approved.value}`)).toMatchObject({
      name: taskFields.name,
      coinReward: 120,
      active: true,
      origin: 'group',
      sourceId: null,
      proposedBy: { playerId: 'p1', playerName: 'Alice' },
    });
    expect(await read(`turnuses/${T}/proposals/p1_0`)).toBeUndefined();
    expect(await readAll(`turnuses/${T}/players/p1/notices`)).toMatchObject([
      {
        kind: 'proposalApproved',
        proposalId: 'p1_0',
        itemKind: 'task',
        itemName: taskFields.name,
        reason: '',
        coins: 0,
        day: 3,
      },
    ]);
    // The group pays nothing for proposals, so the coins and the history stay as they were.
    expect(await read(`turnuses/${T}/players/p1`)).toMatchObject({ coins: 100 });
    expect(await readAll(`turnuses/${T}/players/p1/ledger`)).toEqual([]);
  });

  it('pays its author when the group pays for proposals, into the coin history', async () => {
    await setProposalReward(25);
    await submitProposal(asDb('alice'), T, P1, 'Alice', 1, {
      kind: 'reward',
      name: text('Dřepy pro všechny'),
      description: text(''),
      categories: [],
      price: 250,
      form: 'punish_all',
      minTargets: 0,
      maxTargets: 0,
    });
    const approved = await approveRewardProposal(asDb('admin'), T, 'p1_1', rewardFields);
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;

    expect(await read(`turnuses/${T}/rewards/${approved.value}`)).toMatchObject({
      price: 300,
      proposedBy: { playerId: 'p1', playerName: 'Alice' },
    });
    expect(await read(`turnuses/${T}/players/p1`)).toMatchObject({ coins: 125 });
    expect(await readAll(`turnuses/${T}/players/p1/ledger`)).toMatchObject([
      {
        kind: 'proposal',
        day: 3,
        delta: 25,
        itemName: rewardFields.name,
        itemKind: 'reward',
      },
    ]);
    expect(await readAll(`turnuses/${T}/players/p1/notices`)).toMatchObject([
      { kind: 'proposalApproved', itemKind: 'reward', coins: 25 },
    ]);
  });

  it('turned down, goes away and leaves its author the reason', async () => {
    await submitProposal(asDb('alice'), T, P1, 'Alice', 0, taskDraft);
    expect(await rejectProposal(asDb('admin'), T, 'p1_0', '  ')).toEqual({
      ok: false,
      error: { code: 'REASON_REQUIRED' },
    });
    expect(await rejectProposal(asDb('admin'), T, 'p1_0', 'Takový už máme.')).toEqual({
      ok: true,
      value: undefined,
    });
    expect(await read(`turnuses/${T}/proposals/p1_0`)).toBeUndefined();
    expect(await readAll(`turnuses/${T}/players/p1/notices`)).toMatchObject([
      { kind: 'proposalRejected', reason: 'Takový už máme.', coins: 0, day: 3 },
    ]);
    expect(await read(`turnuses/${T}/players/p1`)).toMatchObject({ coins: 100 });
  });

  it('withdrawn meanwhile, is gone for the organizer and nothing is written', async () => {
    await submitProposal(asDb('alice'), T, P1, 'Alice', 0, taskDraft);
    await withdrawProposal(asDb('alice'), T, 'p1_0');
    expect(await approveTaskProposal(asDb('admin'), T, 'p1_0', taskFields)).toEqual({
      ok: false,
      error: { code: 'PROPOSAL_GONE' },
    });
    expect(await readAll(`turnuses/${T}/players/p1/notices`)).toEqual([]);
    expect((await readAll(`turnuses/${T}/tasks`)).map((task) => task.id)).toEqual(['own']);
  });

  it('finds no slot once all three are taken', async () => {
    for (const slot of [0, 1, 2]) {
      await submitProposal(asDb('alice'), T, P1, 'Alice', slot, taskDraft);
    }
    expect(await submitProposal(asDb('alice'), T, P1, 'Alice', 0, taskDraft)).toEqual({
      ok: false,
      error: { code: 'PROPOSAL_SLOTS_FULL', max: 3 },
    });
  });
});

describe('a proposal for the library', () => {
  const send = () =>
    proposeToLibrary(
      asDb('admin'),
      {
        turnusId: T,
        turnusName: 'Demo',
        itemId: 'own',
        proposedByName: null,
        proposedBy: { playerId: P1, playerName: 'Alice' },
      },
      {
        kind: 'task',
        item: {
          name: text('Vlastní'),
          description: taskFields.description,
          categories: [],
          difficulty: 2,
          minPlayers: 1,
          maxPlayers: 1,
          coinReward: 120,
          manualCoins: false,
        },
      },
    );

  const waiting = async (): Promise<LibraryProposal> => {
    const [first] = await readAll('catalogProposals');
    const { id, ...data } = first ?? {};
    const proposal = parseLibraryProposal(String(id), data);
    if (proposal === null) throw new Error('no proposal');
    return proposal;
  };

  it("becomes a library item, and the group's item its copy", async () => {
    expect(await send()).toEqual({ ok: true, value: undefined });
    const proposal = await waiting();
    expect(proposal).toMatchObject({
      status: 'pending',
      turnusName: 'Demo',
      proposedBy: { playerId: 'p1', playerName: 'Alice' },
    });

    const translated = { ...taskFields, name: { cs: 'Vlastní', en: 'Own', de: 'Eigene' } };
    expect(await approveLibraryProposal(asDb('boss'), proposal, translated)).toEqual({
      ok: true,
      value: undefined,
    });
    expect(await read(`catalogTasks/${proposal.id}`)).toMatchObject({
      name: translated.name,
      version: 1,
      active: true,
    });
    expect(await read(`catalogProposals/${proposal.id}`)).toMatchObject({ status: 'approved' });
    expect(await read(`turnuses/${T}/tasks/own`)).toMatchObject({
      name: text('Vlastní'),
      origin: 'library',
      sourceId: proposal.id,
      sourceVersion: 1,
    });
    // Decided once, it can't be decided again.
    expect(await approveLibraryProposal(asDb('boss'), proposal, translated)).toEqual({
      ok: false,
      error: { code: 'PROPOSAL_GONE' },
    });
  });

  it('still enters the library when the group deleted its item meanwhile', async () => {
    await send();
    const proposal = await waiting();
    await deleteGroupTask(asDb('admin'), T, 'own');
    expect(await approveLibraryProposal(asDb('boss'), proposal, taskFields)).toEqual({
      ok: true,
      value: undefined,
    });
    expect(await read(`catalogTasks/${proposal.id}`)).toMatchObject({ version: 1 });
    expect(await read(`turnuses/${T}/tasks/own`)).toBeUndefined();
  });

  it('turned down, keeps the reason for the organizers and leaves the item alone', async () => {
    await send();
    const proposal = await waiting();
    expect(
      await rejectLibraryProposal(asDb('boss'), proposal.id, 'Takový už v knihovně je.'),
    ).toEqual({ ok: true, value: undefined });
    expect(await read(`catalogProposals/${proposal.id}`)).toMatchObject({
      status: 'rejected',
      ownerNote: 'Takový už v knihovně je.',
    });
    expect(await read(`turnuses/${T}/tasks/own`)).toMatchObject({ origin: 'group' });
  });
});

describe('deleting a character no device holds', () => {
  it('takes the player, its PIN, history, results, notices and proposals with it', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const put = (path: string, data: Record<string, unknown>): Promise<void> =>
        setDoc(doc(db, `turnuses/${T}/${path}`), data);
      await put('players/p2', {
        name: 'Bob',
        coins: 40,
        status: 'approved',
        ownerUids: [],
        needsPick: true,
        activeTask: null,
      });
      await put('players/p2/private/auth', { recoveryPin: '1111' });
      await put('players/p2/ledger/e1', { kind: 'adjust', delta: 10 });
      await put('players/p2/roundResults/2', { day: 2 });
      await put('players/p2/notices/n1', { kind: 'proposalRejected', day: 2 });
      await put('proposals/p2_0', { playerId: 'p2', kind: 'task' });
      await put('proposals/p1_0', { playerId: 'p1', kind: 'task' });
    });

    expect(await deletePlayer(asDb('admin'), T, 'p2')).toEqual({ ok: true, value: undefined });

    for (const gone of [
      'players/p2',
      'players/p2/private/auth',
      'players/p2/ledger/e1',
      'players/p2/roundResults/2',
      'players/p2/notices/n1',
      'proposals/p2_0',
    ]) {
      expect(await read(`turnuses/${T}/${gone}`)).toBeUndefined();
    }
    expect(await read(`turnuses/${T}/proposals/p1_0`)).toBeDefined();
  });

  it('is refused while a device holds the character', async () => {
    await expect(deletePlayer(asDb('admin'), T, 'p1')).rejects.toThrow();
    expect(await read(`turnuses/${T}/players/p1`)).toBeDefined();
  });
});
