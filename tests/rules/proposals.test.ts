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
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

/**
 * Proposals (spec 5), written as an attacker like access.test.ts: a player fills at most their own
 * three slots and reads only their own; an organizer decides them and tells the author only in the
 * commit that takes the proposal away. An organizer sends only their own group's own items to the
 * library, and the app owner, deciding, changes nothing on the group's item but its tie.
 */
const T = 'demo';
const OTHER = 'other';
let env: RulesTestEnvironment;

const authed = (uid: string): Firestore =>
  env.authenticatedContext(uid).firestore() as unknown as Firestore;
const path = (suffix: string, t = T): string => `turnuses/${t}/${suffix}`;
const text = (cs: string) => ({ cs, en: '', de: '' });

const taskProposal = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  kind: 'task',
  name: text('Zpívat u snídaně'),
  description: text(''),
  categories: [],
  difficulty: 2,
  minPlayers: 1,
  maxPlayers: 1,
  playerId: 'p1',
  playerName: 'Alice',
  createdAt: serverTimestamp(),
  ...overrides,
});

const rewardProposal = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  kind: 'reward',
  name: text('Dřepy pro všechny'),
  description: text(''),
  categories: [],
  price: 300,
  form: 'punish_all',
  minTargets: 0,
  maxTargets: 0,
  playerId: 'p1',
  playerName: 'Alice',
  createdAt: serverTimestamp(),
  ...overrides,
});

const libraryProposal = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  kind: 'task',
  item: {
    name: { cs: 'Vlastní úkol', en: '', de: '' },
    description: text(''),
    categories: [],
    difficulty: 1,
    minPlayers: 1,
    maxPlayers: 1,
    coinReward: 100,
    manualCoins: false,
  },
  turnusId: T,
  turnusName: 'Demo',
  itemId: 'own',
  proposedByName: null,
  proposedBy: null,
  status: 'pending',
  ownerNote: '',
  createdAt: serverTimestamp(),
  ...overrides,
});

const notice = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  kind: 'proposalApproved',
  proposalId: 'p1_0',
  itemKind: 'task',
  itemName: text('Zpívat u snídaně'),
  reason: '',
  coins: 0,
  day: 3,
  createdAt: serverTimestamp(),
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
    const put = (suffix: string, data: Record<string, unknown>, t = T): Promise<void> =>
      setDoc(doc(db, path(suffix, t)), data);

    await setDoc(doc(db, 'owners/boss'), {});
    await setDoc(doc(db, `turnuses/${T}`), { name: 'Demo', currentDay: 3, dayLocked: false });
    await setDoc(doc(db, `turnuses/${OTHER}`), { name: 'Jiná', currentDay: 1, dayLocked: false });
    for (const [uid, role, t] of [
      ['admin', 'admin', T],
      ['alice', 'player', T],
      ['bob', 'player', T],
      ['stranger', 'admin', OTHER],
    ] as const) {
      await put(`members/${uid}`, { role, epoch: 0 }, t);
      await put(`roles/${uid}`, { role, epoch: 0 }, t);
    }
    for (const [pid, name, uid] of [
      ['p1', 'Alice', 'alice'],
      ['p2', 'Bob', 'bob'],
    ] as const) {
      await put(`players/${pid}`, { name, coins: 100, status: 'approved', ownerUids: [uid] });
      await put(`ownerIndex/${uid}`, { playerId: pid });
    }
    await put('tasks/own', { name: text('Vlastní úkol'), origin: 'group', sourceId: null });
    await put('tasks/copy', { name: text('Z knihovny'), origin: 'library', sourceId: 'lib' });
    await put('proposals/p2_0', taskProposal({ playerId: 'p2', playerName: 'Bob' }));
  });
});

const seedProposal = (id: string, data: Record<string, unknown>): Promise<void> =>
  env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), path(`proposals/${id}`)), data);
  });

const seedLibraryProposal = (id: string, data: Record<string, unknown>): Promise<void> =>
  env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), `catalogProposals/${id}`), data);
  });

describe("a player's proposals", () => {
  it('fills only their own three slots', async () => {
    const db = authed('alice');
    for (const slot of [0, 1, 2]) {
      await assertSucceeds(setDoc(doc(db, path(`proposals/p1_${slot}`)), taskProposal()));
    }
    await assertFails(setDoc(doc(db, path('proposals/p1_3')), taskProposal()));
    await assertFails(setDoc(doc(db, path('proposals/p1_x')), taskProposal()));
  });

  it("can't take someone else's slot, name or character", async () => {
    const db = authed('alice');
    await assertFails(
      setDoc(doc(db, path('proposals/p2_1')), taskProposal({ playerId: 'p2', playerName: 'Bob' })),
    );
    await assertFails(setDoc(doc(db, path('proposals/p2_1')), taskProposal()));
    await assertFails(setDoc(doc(db, path('proposals/p1_0')), taskProposal({ playerName: 'Bob' })));
  });

  it('needs a character: an organizer without one proposes nothing', async () => {
    await assertFails(setDoc(doc(authed('admin'), path('proposals/p1_0')), taskProposal()));
  });

  it('holds to the shape of a task or a reward', async () => {
    const db = authed('alice');
    const at = doc(db, path('proposals/p1_0'));
    await assertFails(setDoc(at, taskProposal({ difficulty: 7 })));
    await assertFails(setDoc(at, taskProposal({ minPlayers: 3, maxPlayers: 2 })));
    await assertFails(setDoc(at, taskProposal({ coinReward: 500 })));
    await assertFails(setDoc(at, taskProposal({ name: text('') })));
    await assertFails(setDoc(at, rewardProposal({ minTargets: 1, maxTargets: 1 })));
    await assertFails(setDoc(at, rewardProposal({ form: 'punish_someone' })));
    await assertFails(setDoc(at, rewardProposal({ price: -1 })));
    await assertSucceeds(
      setDoc(at, rewardProposal({ form: 'punish_someone', minTargets: 1, maxTargets: 2 })),
    );
  });

  it('is never written over, even by its author', async () => {
    await seedProposal('p1_0', taskProposal());
    const db = authed('alice');
    await assertFails(setDoc(doc(db, path('proposals/p1_0')), taskProposal({ difficulty: 3 })));
    await assertFails(updateDoc(doc(db, path('proposals/p1_0')), { difficulty: 3 }));
  });

  it('shows to its author and the organizers, never to another player', async () => {
    await seedProposal('p1_0', taskProposal());
    await assertSucceeds(getDoc(doc(authed('alice'), path('proposals/p1_0'))));
    await assertFails(getDoc(doc(authed('bob'), path('proposals/p1_0'))));
    await assertSucceeds(getDocs(collection(authed('admin'), path('proposals'))));
    await assertFails(getDocs(collection(authed('alice'), path('proposals'))));
    await assertSucceeds(
      getDocs(query(collection(authed('alice'), path('proposals')), where('playerId', '==', 'p1'))),
    );
    await assertFails(getDocs(collection(authed('stranger'), path('proposals'))));
  });

  it('is withdrawn by its author or decided by an organizer, nobody else', async () => {
    await seedProposal('p1_0', taskProposal());
    await assertFails(deleteDoc(doc(authed('bob'), path('proposals/p1_0'))));
    await assertFails(deleteDoc(doc(authed('stranger'), path('proposals/p1_0'))));
    await assertSucceeds(deleteDoc(doc(authed('alice'), path('proposals/p1_0'))));
    await assertSucceeds(deleteDoc(doc(authed('admin'), path('proposals/p2_0'))));
  });
});

describe('the notice of a decided proposal', () => {
  it('reaches the author only in the commit that takes the proposal away', async () => {
    await seedProposal('p1_0', taskProposal());
    const db = authed('admin');
    await assertFails(setDoc(doc(db, path('players/p1/notices/n1')), notice()));

    const batch = writeBatch(db);
    batch.delete(doc(db, path('proposals/p1_0')));
    batch.set(doc(db, path('players/p1/notices/n1')), notice());
    await assertSucceeds(batch.commit());
  });

  it('goes to the author alone, from an organizer alone', async () => {
    await seedProposal('p1_0', taskProposal());
    const admin = authed('admin');
    const wrongInbox = writeBatch(admin);
    wrongInbox.delete(doc(admin, path('proposals/p1_0')));
    wrongInbox.set(doc(admin, path('players/p2/notices/n1')), notice());
    await assertFails(wrongInbox.commit());

    const alice = authed('alice');
    const own = writeBatch(alice);
    own.delete(doc(alice, path('proposals/p1_0')));
    own.set(doc(alice, path('players/p1/notices/n1')), notice({ coins: 500 }));
    await assertFails(own.commit());
  });
});

describe('proposals for the library', () => {
  it("are sent only by an organizer of the item's group, and only for its own items", async () => {
    await assertSucceeds(setDoc(doc(authed('admin'), 'catalogProposals/a'), libraryProposal()));
    await assertFails(
      setDoc(doc(authed('admin'), 'catalogProposals/b'), libraryProposal({ itemId: 'copy' })),
    );
    await assertFails(
      setDoc(doc(authed('admin'), 'catalogProposals/c'), libraryProposal({ itemId: 'missing' })),
    );
    await assertFails(setDoc(doc(authed('stranger'), 'catalogProposals/d'), libraryProposal()));
    await assertFails(setDoc(doc(authed('alice'), 'catalogProposals/e'), libraryProposal()));
  });

  it('carry the real group name and no made-up author or decision', async () => {
    const db = authed('admin');
    await assertFails(
      setDoc(doc(db, 'catalogProposals/a'), libraryProposal({ turnusName: 'Jiná' })),
    );
    await assertFails(
      setDoc(doc(db, 'catalogProposals/b'), libraryProposal({ proposedByName: 'Alice' })),
    );
    await assertFails(
      setDoc(
        doc(db, 'catalogProposals/c'),
        libraryProposal({ proposedBy: { playerId: 'p1', playerName: 'Alice' } }),
      ),
    );
    await assertFails(
      setDoc(doc(db, 'catalogProposals/d'), libraryProposal({ status: 'approved' })),
    );
  });

  it("show to the owner and the group's organizers, never to another group", async () => {
    await seedLibraryProposal('a', libraryProposal());
    await assertSucceeds(getDoc(doc(authed('admin'), 'catalogProposals/a')));
    await assertSucceeds(
      getDocs(query(collection(authed('admin'), 'catalogProposals'), where('turnusId', '==', T))),
    );
    await assertFails(getDoc(doc(authed('stranger'), 'catalogProposals/a')));
    await assertFails(getDoc(doc(authed('alice'), 'catalogProposals/a')));
    await assertSucceeds(
      getDocs(
        query(collection(authed('boss'), 'catalogProposals'), where('status', '==', 'pending')),
      ),
    );
  });

  it('are decided by the owner alone, who changes nothing but the decision', async () => {
    await seedLibraryProposal('a', libraryProposal());
    await assertFails(
      updateDoc(doc(authed('admin'), 'catalogProposals/a'), {
        status: 'rejected',
        ownerNote: 'Ne',
      }),
    );
    await assertFails(updateDoc(doc(authed('boss'), 'catalogProposals/a'), { turnusName: 'Jiná' }));
    await assertSucceeds(
      updateDoc(doc(authed('boss'), 'catalogProposals/a'), {
        status: 'rejected',
        ownerNote: 'Už v knihovně je.',
      }),
    );
    await assertFails(
      updateDoc(doc(authed('boss'), 'catalogProposals/a'), { status: 'approved', ownerNote: '' }),
    );
  });

  it("let the owner tie the group's item to the new library item, and do nothing else to it", async () => {
    await seedLibraryProposal('a', libraryProposal());
    const db = authed('boss');
    const item = doc(db, path('tasks/own'));

    const approve = (extra: Record<string, unknown>) => {
      const batch = writeBatch(db);
      batch.set(doc(db, 'catalogTasks/a'), {
        ...(libraryProposal().item as Record<string, unknown>),
        active: true,
        version: 1,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'catalogProposals/a'), { status: 'approved' });
      batch.update(item, { origin: 'library', sourceId: 'a', sourceVersion: 1, ...extra });
      return batch.commit();
    };
    await assertFails(approve({ name: text('Přepsáno') }));
    await assertFails(updateDoc(item, { origin: 'library', sourceId: 'a', sourceVersion: 1 }));
    await assertSucceeds(approve({}));
  });

  it('are taken back by the organizers while waiting, by the owner any time', async () => {
    await seedLibraryProposal('a', libraryProposal());
    await seedLibraryProposal('b', libraryProposal({ status: 'rejected', ownerNote: 'Ne' }));
    await assertFails(deleteDoc(doc(authed('stranger'), 'catalogProposals/a')));
    await assertSucceeds(deleteDoc(doc(authed('admin'), 'catalogProposals/a')));
    await assertFails(deleteDoc(doc(authed('admin'), 'catalogProposals/b')));
    await assertSucceeds(deleteDoc(doc(authed('boss'), 'catalogProposals/b')));
  });
});
