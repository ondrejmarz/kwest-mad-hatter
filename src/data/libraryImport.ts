import { doc, type Firestore, getDocs, serverTimestamp } from 'firebase/firestore';

import { deriveReward } from '../domain/coins';
import {
  diffRewardContent,
  diffTaskContent,
  type LibraryReward,
  type LibraryTask,
  libraryCoins,
  nextLibraryVersion,
  type RewardContent,
  type TaskContent,
} from '../domain/library';

import { type BatchWrite, commitInBatches } from './batches';
import { importedTargets, type ParsedReward, type ParsedTask } from './importCatalog';
import { libraryRewardDoc, libraryRewardsCol, libraryTaskDoc, libraryTasksCol } from './paths';
import { parseLibraryReward, parseLibraryTask } from './schemas/catalog';

/**
 * The TSV import into the library (spec 4), the same table as a group's import, matched to the
 * library by the Czech name. A new row becomes a new item at version 1. A row that changes an item
 * moves its version on, which is what offers the change to the groups that copied it; a row that
 * changes nothing leaves the item and its version alone, so importing the same table twice offers
 * nobody anything. An item switched off stays off, and coins set by hand stay.
 */
export interface LibraryImportPlan<Parsed, Content> {
  readonly toCreate: readonly Parsed[];
  readonly toUpdate: readonly {
    readonly id: string;
    readonly version: number;
    readonly next: Content;
  }[];
  readonly unchanged: number;
}

const byName = <T extends { readonly name: { readonly cs: string } }>(
  items: readonly T[],
): Map<string, T> => new Map(items.map((item) => [item.name.cs, item] as const));

export function planLibraryTaskImport(
  parsed: readonly ParsedTask[],
  library: readonly LibraryTask[],
): LibraryImportPlan<ParsedTask, TaskContent> {
  const existing = byName(library);
  const toCreate: ParsedTask[] = [];
  const toUpdate: { id: string; version: number; next: TaskContent }[] = [];
  let unchanged = 0;
  for (const task of parsed) {
    const match = existing.get(task.name.cs);
    if (match === undefined) {
      toCreate.push(task);
      continue;
    }
    const next: TaskContent = {
      name: task.name,
      description: task.description,
      categories: task.categories,
      difficulty: task.difficulty,
      minPlayers: task.minPlayers,
      maxPlayers: task.maxPlayers,
      coinReward: match.manualCoins ? match.coinReward : deriveReward(task.difficulty),
    };
    const current = { ...match, coinReward: libraryCoins(match) };
    if (diffTaskContent(current, next).length === 0) unchanged += 1;
    else toUpdate.push({ id: match.id, version: match.version, next });
  }
  return { toCreate, toUpdate, unchanged };
}

export function planLibraryRewardImport(
  parsed: readonly ParsedReward[],
  library: readonly LibraryReward[],
): LibraryImportPlan<ParsedReward, RewardContent> {
  const existing = byName(library);
  const toCreate: ParsedReward[] = [];
  const toUpdate: { id: string; version: number; next: RewardContent }[] = [];
  let unchanged = 0;
  for (const reward of parsed) {
    const match = existing.get(reward.name.cs);
    if (match === undefined) {
      toCreate.push(reward);
      continue;
    }
    // The table carries no tags for rewards (the form is the tag), so an item keeps its own.
    const next: RewardContent = {
      name: reward.name,
      description: reward.description,
      categories: match.categories,
      price: reward.price,
      form: reward.form,
      ...importedTargets(reward, match),
    };
    if (diffRewardContent(match, next).length === 0) unchanged += 1;
    else toUpdate.push({ id: match.id, version: match.version, next });
  }
  return { toCreate, toUpdate, unchanged };
}

export interface LibraryImportResult {
  readonly created: number;
  readonly updated: number;
  readonly unchanged: number;
}

/** Reads the library fresh, plans against it and writes the plan in batches. */
export async function applyLibraryTaskImport(
  db: Firestore,
  parsed: readonly ParsedTask[],
): Promise<LibraryImportResult> {
  const snap = await getDocs(libraryTasksCol(db));
  const library = snap.docs.flatMap((docSnap) => {
    const task = parseLibraryTask(docSnap.id, docSnap.data());
    return task === null ? [] : [task];
  });
  const plan = planLibraryTaskImport(parsed, library);
  const writes: BatchWrite[] = [
    ...plan.toCreate.map(
      (task): BatchWrite =>
        (batch) =>
          batch.set(doc(libraryTasksCol(db)), {
            ...task,
            coinReward: deriveReward(task.difficulty),
            manualCoins: false,
            active: true,
            version: nextLibraryVersion(null),
            updatedAt: serverTimestamp(),
          }),
    ),
    ...plan.toUpdate.map(
      ({ id, version, next }): BatchWrite =>
        (batch) =>
          batch.update(libraryTaskDoc(db, id), {
            ...next,
            version: nextLibraryVersion(version),
            updatedAt: serverTimestamp(),
          }),
    ),
  ];
  await commitInBatches(db, writes);
  return {
    created: plan.toCreate.length,
    updated: plan.toUpdate.length,
    unchanged: plan.unchanged,
  };
}

export async function applyLibraryRewardImport(
  db: Firestore,
  parsed: readonly ParsedReward[],
): Promise<LibraryImportResult> {
  const snap = await getDocs(libraryRewardsCol(db));
  const library = snap.docs.flatMap((docSnap) => {
    const reward = parseLibraryReward(docSnap.id, docSnap.data());
    return reward === null ? [] : [reward];
  });
  const plan = planLibraryRewardImport(parsed, library);
  const writes: BatchWrite[] = [
    ...plan.toCreate.map((reward): BatchWrite => {
      const { targets: _row, ...fields } = reward;
      return (batch) =>
        batch.set(doc(libraryRewardsCol(db)), {
          ...fields,
          categories: [],
          ...importedTargets(reward),
          exclusivePerDay: true,
          active: true,
          version: nextLibraryVersion(null),
          updatedAt: serverTimestamp(),
        });
    }),
    ...plan.toUpdate.map(
      ({ id, version, next }): BatchWrite =>
        (batch) =>
          batch.update(libraryRewardDoc(db, id), {
            ...next,
            version: nextLibraryVersion(version),
            updatedAt: serverTimestamp(),
          }),
    ),
  ];
  await commitInBatches(db, writes);
  return {
    created: plan.toCreate.length,
    updated: plan.toUpdate.length,
    unchanged: plan.unchanged,
  };
}
