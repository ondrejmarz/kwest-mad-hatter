import type { DocumentData } from 'firebase/firestore';
import { z } from 'zod';

import type { LibraryReward, LibraryTask, StoredTask } from '../../domain/library';
import type { Reward, Task } from '../../domain/types';

import {
  parseDoc,
  zLocalizedText,
  zPlayerId,
  zRewardId,
  zTaskId,
  zTimestampMillis,
} from './shared';

/**
 * A group item's tie to the library (spec 4). Items from before the library read as the group's
 * own, so older groups need no migration.
 */
const itemSource = {
  origin: z.enum(['library', 'group']).default('group'),
  sourceId: z.string().nullable().default(null),
  sourceVersion: z.number().int().positive().nullable().default(null),
  modified: z.boolean().default(false),
};

/** The player whose proposal an item was (spec 5); items from before proposals had none. */
const proposedBy = {
  proposedBy: z.object({ playerId: zPlayerId, playerName: z.string() }).nullable().default(null),
};

/**
 * Turnus-scoped catalog copies (spec 4). `manualCoins` marks a task whose coins were
 * overridden by an admin and must not be recomputed when coefficients change (spec 5);
 * it lives only on the document, not in the pure `Task` type.
 */
export const taskSchema = z.object({
  id: zTaskId,
  name: zLocalizedText,
  description: zLocalizedText,
  categories: z.array(zLocalizedText).readonly(),
  difficulty: z.number(),
  minPlayers: z.number(),
  maxPlayers: z.number(),
  coinReward: z.number(),
  usedByPlayerIds: z.array(zPlayerId).readonly(),
  active: z.boolean(),
  manualCoins: z.boolean(),
  ...itemSource,
  ...proposedBy,
});

export type TaskDoc = z.infer<typeof taskSchema>;

export const parseTask = (id: string, data: DocumentData): Task | null =>
  parseDoc(taskSchema, 'task', id, data) as Task | null;

/** Full document incl. `manualCoins` — used by the importer to preserve overridden coins. */
export const parseTaskDoc = (id: string, data: DocumentData): StoredTask | null =>
  parseDoc(taskSchema, 'task', id, data);

export const rewardSchema = z.object({
  id: zRewardId,
  name: zLocalizedText,
  description: zLocalizedText,
  categories: z.array(zLocalizedText).readonly(),
  price: z.number(),
  form: z.enum(['reward', 'punish_someone', 'punish_all']),
  minTargets: z.number(),
  maxTargets: z.number(),
  exclusivePerDay: z.boolean(),
  active: z.boolean(),
  ...itemSource,
  ...proposedBy,
});

export const parseReward = (id: string, data: DocumentData): Reward | null =>
  parseDoc(rewardSchema, 'reward', id, data) as Reward | null;

/**
 * The library (spec 4), kept by the app owner in `catalogTasks` and `catalogRewards`. Every edit
 * adds one to `version`; a copy in a group remembers the version it was taken at. Items from before
 * the library kept versions read as version 1.
 */
const libraryMeta = {
  version: z.number().int().positive().default(1),
  updatedAt: zTimestampMillis.nullable().default(null),
};

export const libraryTaskSchema = z.object({
  id: zTaskId,
  name: zLocalizedText,
  description: zLocalizedText,
  categories: z.array(zLocalizedText).readonly(),
  difficulty: z.number(),
  minPlayers: z.number(),
  maxPlayers: z.number(),
  coinReward: z.number(),
  manualCoins: z.boolean().default(false),
  active: z.boolean().default(true),
  ...libraryMeta,
});

export const parseLibraryTask = (id: string, data: DocumentData): LibraryTask | null =>
  parseDoc(libraryTaskSchema, 'library task', id, data);

export const libraryRewardSchema = z.object({
  id: zRewardId,
  name: zLocalizedText,
  description: zLocalizedText,
  categories: z.array(zLocalizedText).readonly().default([]),
  price: z.number(),
  form: z.enum(['reward', 'punish_someone', 'punish_all']),
  minTargets: z.number(),
  maxTargets: z.number(),
  exclusivePerDay: z.boolean().default(true),
  active: z.boolean().default(true),
  ...libraryMeta,
});

export const parseLibraryReward = (id: string, data: DocumentData): LibraryReward | null =>
  parseDoc(libraryRewardSchema, 'library reward', id, data);
