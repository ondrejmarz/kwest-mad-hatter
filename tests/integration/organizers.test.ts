import { readFileSync } from 'node:fs';

import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, type Firestore, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  cancelOrganizerInvite,
  createOrganizerInvite,
  disableAdminCode,
  setGroupArchived,
} from '../../src/data/organizerAdmin';
import { fillGroup, finishGroup } from '../../src/data/groupSetup';
import { createGroup } from '../../src/data/transactions/createGroup';
import { joinTurnus } from '../../src/data/transactions/joinTurnus';
import { removeOrganizer } from '../../src/data/transactions/removeOrganizer';
import { DEFAULT_GROUP_SETTINGS, type GroupDraft, type GroupSetup } from '../../src/domain/group';
import { INVITE_LIFETIME_MS } from '../../src/domain/organizers';

/**
 * The owner's and organizers' writes (spec 2) against the emulator with the rules on: founding a
 * group, an invite that makes one organizer, demoting one. Reads for assertions bypass the rules.
 */
const T = 'demo';
const INVITE = 'K7M2P9QX';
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

const draft = (overrides: Partial<GroupDraft> = {}): GroupDraft => ({
  name: 'Letní tábor',
  slug: 'letni-tabor',
  playerCode: 'leto26',
  settings: DEFAULT_GROUP_SETTINGS,
  ...overrides,
});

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
    await setDoc(doc(db, 'owners/boss'), {});
    await setDoc(doc(db, `turnuses/${T}`), {
      name: 'Demo',
      slug: T,
      archived: false,
      currentDay: 1,
      dayLocked: false,
      memberEpoch: 0,
    });
    await put('private/config', { playerCode: 'PLAY01', adminCode: 'ADMIN1' });
    for (const [uid, role] of [
      ['admin', 'admin'],
      ['admin2', 'admin'],
      ['alice', 'player'],
    ] as const) {
      await put(`members/${uid}`, { role, epoch: 0 });
      await put(`roles/${uid}`, { role, epoch: 0 });
    }
    await put(`organizerInvites/${INVITE}`, {
      createdAt: Timestamp.now(),
      expiresAt: Timestamp.fromMillis(Date.now() + 60 * 60 * 1000),
      createdBy: 'admin',
    });
  });
});

describe('createGroup', () => {
  const EMPTY: GroupSetup = { copyFrom: null, taskIds: [], rewardIds: [] };

  it('founds a hidden group with its code, then a first invite once it is finished', async () => {
    const result = await createGroup(asDb('boss'), draft(), EMPTY);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.turnusId).toBe('letni-tabor');
    expect(await read('turnuses/letni-tabor')).toMatchObject({
      name: 'Letní tábor',
      slug: 'letni-tabor',
      archived: true,
      currentDay: 1,
      memberEpoch: 0,
      startingCoins: DEFAULT_GROUP_SETTINGS.startingCoins,
      setup: EMPTY,
    });
    expect(await read('turnuses/letni-tabor/private/config')).toEqual({ playerCode: 'LETO26' });
    expect(await fillGroup(asDb('boss'), 'letni-tabor')).toEqual({
      ok: true,
      value: { tasks: 0, rewards: 0, lost: 0 },
    });
    const finished = await finishGroup(asDb('boss'), 'boss', 'letni-tabor');
    if (!finished.ok) throw new Error('not finished');
    expect((await read('turnuses/letni-tabor'))?.setup).toBeNull();
    const invite = await read(`turnuses/letni-tabor/organizerInvites/${finished.value.code}`);
    expect(invite?.createdBy).toBe('boss');
  });

  it('refuses a slug that is taken, and anyone but the owner', async () => {
    expect(await createGroup(asDb('boss'), draft({ slug: T }), EMPTY)).toEqual({
      ok: false,
      error: { code: 'GROUP_SLUG_TAKEN' },
    });
    expect((await createGroup(asDb('admin'), draft(), EMPTY)).ok).toBe(false);
    expect(await read('turnuses/letni-tabor')).toBeUndefined();
  });

  it('refuses a bad draft before touching anything', async () => {
    expect(await createGroup(asDb('boss'), draft({ slug: 'a/b' }), EMPTY)).toEqual({
      ok: false,
      error: { code: 'GROUP_SLUG_INVALID' },
    });
  });

  it('keeps everyone out until it is finished, then takes its first organizer and opens', async () => {
    const result = await createGroup(asDb('boss'), draft(), EMPTY);
    if (!result.ok) throw new Error('not created');
    expect((await joinTurnus(asDb('bara'), 'letni-tabor', 'bara', 'leto26')).ok).toBe(false);
    // Not open while it is being founded.
    expect((await setGroupArchived(asDb('boss'), 'letni-tabor', false)).ok).toBe(false);
    const finished = await finishGroup(asDb('boss'), 'boss', 'letni-tabor');
    if (!finished.ok) throw new Error('not finished');
    expect(await joinTurnus(asDb('cyril'), 'letni-tabor', 'cyril', finished.value.code)).toEqual({
      ok: true,
      value: 'admin',
    });
    expect(await joinTurnus(asDb('bara'), 'letni-tabor', 'bara', 'leto26')).toEqual({
      ok: true,
      value: 'player',
    });
    expect((await setGroupArchived(asDb('boss'), 'letni-tabor', false)).ok).toBe(true);
    expect((await read('turnuses/letni-tabor'))?.archived).toBe(false);
  });
});

describe('redeeming an invite', () => {
  it('makes one organizer and uses the invite up', async () => {
    expect(await joinTurnus(asDb('newbie'), T, 'newbie', INVITE)).toEqual({
      ok: true,
      value: 'admin',
    });
    expect(await read(`turnuses/${T}/members/newbie`)).toMatchObject({ role: 'admin', epoch: 0 });
    expect(await read(`turnuses/${T}/roles/newbie`)).toEqual({ role: 'admin', epoch: 0 });
    expect(await read(`turnuses/${T}/organizerInvites/${INVITE}`)).toBeUndefined();
    expect(await joinTurnus(asDb('newbie2'), T, 'newbie2', INVITE)).toEqual({
      ok: false,
      error: { code: 'INVALID_CODE' },
    });
  });

  it('promotes a player through the hidden unlock, typed in lower case', async () => {
    expect(await joinTurnus(asDb('alice'), T, 'alice', INVITE.toLowerCase())).toEqual({
      ok: true,
      value: 'admin',
    });
    expect(await read(`turnuses/${T}/roles/alice`)).toEqual({ role: 'admin', epoch: 0 });
  });

  it('is made by an organizer to last a day', async () => {
    const result = await createOrganizerInvite(asDb('admin'), T, 'admin');
    if (!result.ok) throw new Error('no invite');
    const stored = await read(`turnuses/${T}/organizerInvites/${result.value.code}`);
    const expiresAt = (stored?.expiresAt as Timestamp).toMillis();
    expect(expiresAt - Date.now()).toBeGreaterThan(INVITE_LIFETIME_MS - 60_000);
    expect(expiresAt - Date.now()).toBeLessThanOrEqual(INVITE_LIFETIME_MS);
    expect((await createOrganizerInvite(asDb('alice'), T, 'alice')).ok).toBe(false);
  });

  it('can be cancelled, after which it lets nobody in', async () => {
    expect((await cancelOrganizerInvite(asDb('admin'), T, INVITE)).ok).toBe(true);
    expect((await joinTurnus(asDb('newbie'), T, 'newbie', INVITE)).ok).toBe(false);
  });

  it('works on after the owner switches the admin code off, which no longer does', async () => {
    expect((await disableAdminCode(asDb('boss'), T)).ok).toBe(true);
    expect(await read(`turnuses/${T}/private/config`)).toEqual({ playerCode: 'PLAY01' });
    expect((await joinTurnus(asDb('newbie'), T, 'newbie', 'ADMIN1')).ok).toBe(false);
    expect(await joinTurnus(asDb('newbie2'), T, 'newbie2', INVITE)).toEqual({
      ok: true,
      value: 'admin',
    });
  });
});

describe('removeOrganizer', () => {
  it('lets an organizer demote another to player', async () => {
    expect(await removeOrganizer(asDb('admin'), T, 'admin2')).toEqual({
      ok: true,
      value: undefined,
    });
    expect(await read(`turnuses/${T}/members/admin2`)).toMatchObject({ role: 'player' });
    expect(await read(`turnuses/${T}/roles/admin2`)).toEqual({ role: 'player', epoch: 0 });
  });

  it('lets the owner demote an organizer, but not a player', async () => {
    expect((await removeOrganizer(asDb('boss'), T, 'admin')).ok).toBe(true);
    expect((await removeOrganizer(asDb('alice'), T, 'admin2')).ok).toBe(false);
    expect(await read(`turnuses/${T}/roles/admin2`)).toEqual({ role: 'admin', epoch: 0 });
  });
});
