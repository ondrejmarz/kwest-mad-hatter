import { doc, type Firestore, getDocs } from 'firebase/firestore';

import { deriveReward } from '../domain/coins';
import { editMarksModified, type StoredTask } from '../domain/library';
import type { LocalizedText, Reward, RewardForm } from '../domain/types';

import { type BatchWrite, commitInBatches } from './batches';
import { OWN_ITEM } from './catalogAdmin';
import { rewardDoc, rewardsCol, taskDoc, tasksCol } from './paths';
import { parseReward, parseTaskDoc } from './schemas/catalog';

/**
 * TSV catalog import (spec 10). Pasting from a spreadsheet, tab-separated. Every localized
 * value — name, description and each category tag — is one cell written `cs|en|de` (en/de
 * optional, filled from cs at display). Categories are the trailing cells, any number of them,
 * to the end of the line. Matching is by the Czech name so a re-import updates existing rows
 * without losing their state — `usedByPlayerIds`, `active` and overridden coins (`manualCoins`)
 * are preserved; auto coins are recomputed.
 *
 *   task:   name ⇥ description ⇥ difficulty ⇥ size(N or N-M) ⇥ tag ⇥ tag ⇥ …
 *   reward: name ⇥ description ⇥ price ⇥ form ⇥ targets(N or N-M)
 *
 * A reward's form is its tag, so it has no tag columns. Its targets matter only to "punish someone";
 * left empty there, a new reward needs one target and an existing one keeps its own. A first row
 * whose difficulty or price is not a number is a header and is skipped, so a sheet's heading row
 * may come along.
 */
export interface ParsedTask {
  readonly name: LocalizedText;
  readonly description: LocalizedText;
  readonly difficulty: number;
  readonly minPlayers: number;
  readonly maxPlayers: number;
  readonly categories: readonly LocalizedText[];
}

export interface TargetRange {
  readonly minTargets: number;
  readonly maxTargets: number;
}

export interface ParsedReward {
  readonly name: LocalizedText;
  readonly description: LocalizedText;
  readonly price: number;
  readonly form: RewardForm;
  /** The targets the row asks for; null when its cell is empty or the form takes none. */
  readonly targets: TargetRange | null;
}

/**
 * A quoted cell starting at `start` (its opening quote): the value with doubled quotes undone, and
 * where the text after the closing quote begins. A spreadsheet quotes a copied cell that holds a line
 * break, a tab or a quote. Null when the quote does not close right before a tab, a line break or the
 * end: then it is just the cell's first character.
 */
function readQuoted(text: string, start: number): { value: string; end: number } | null {
  let value = '';
  let i = start + 1;
  while (i < text.length) {
    const char = text[i];
    if (char !== '"') {
      value += char;
      i += 1;
    } else if (text[i + 1] === '"') {
      value += '"';
      i += 2;
    } else {
      const next = text[i + 1];
      return next === undefined || next === '\t' || next === '\n' ? { value, end: i + 1 } : null;
    }
  }
  return null;
}

/** Pasted tab-separated text as rows of cells, quoted cells included; blank rows are dropped. */
export function parseTsv(tsv: string): string[][] {
  const text = tsv.replace(/\r\n?/g, '\n');
  const rows: string[][] = [];
  let row: string[] = [];
  let i = 0;
  for (;;) {
    const quoted = text[i] === '"' ? readQuoted(text, i) : null;
    if (quoted !== null) {
      row.push(quoted.value);
      i = quoted.end;
    } else {
      let end = i;
      while (end < text.length && text[end] !== '\t' && text[end] !== '\n') end += 1;
      row.push(text.slice(i, end));
      i = end;
    }
    if (text[i] === '\t') {
      i += 1;
      continue;
    }
    rows.push(row);
    row = [];
    i += 1;
    if (i >= text.length) break;
  }
  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ''));
}

/** A number as a spreadsheet may copy it: `1 500`, `3,0` or `3.0`. Null when there is none. */
function parseNumber(raw: string): number | null {
  const text = raw.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
  if (text === '') return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

/** Rows of a pasted table without its heading row, told apart by `numberColumn` holding no number. */
function dataRows(tsv: string, numberColumn: number): string[][] {
  const rows = parseTsv(tsv);
  const first = rows[0]?.[numberColumn]?.trim() ?? '';
  return first !== '' && parseNumber(first) === null ? rows.slice(1) : rows;
}

/**
 * One `cs|en|de` cell → a trilingual value. `cs` is everything before the first pipe; `de`
 * is everything after the second, so a stray pipe in the (longer) German text survives.
 * Missing languages stay empty and fall back to `cs` at display.
 */
export function parseLocalized(cell: string): LocalizedText {
  const parts = cell.split('|');
  return {
    cs: (parts[0] ?? '').trim(),
    en: (parts[1] ?? '').trim(),
    de: parts.slice(2).join('|').trim(),
  };
}

/** Inverse of `parseLocalized` for the admin editors: `cs` alone when there is no translation. */
export function serializeLocalized(text: LocalizedText): string {
  return text.en === '' && text.de === '' ? text.cs : `${text.cs}|${text.en}|${text.de}`;
}

/** Parse a category-tags textarea (one `cs|en|de` per line) — the admin editors' tag input. */
export function parseLocalizedLines(text: string): LocalizedText[] {
  return text
    .split('\n')
    .map(parseLocalized)
    .filter((tag) => tag.cs.length > 0);
}

function parseTags(cells: readonly string[]): LocalizedText[] {
  return cells.map(parseLocalized).filter((tag) => tag.cs.length > 0);
}

function clampDifficulty(raw: string): number {
  const value = parseNumber(raw);
  return value === null ? 1 : Math.min(6, Math.max(1, Math.round(value)));
}

/**
 * Group size cell: "" or "1" → solo (1/1); "N" → exactly N; "N-M" or "N:M" → a range. Counts all
 * participants incl. the initiator. Clamped so min ≥ 1 and max ≥ min.
 */
export function parseGroupSize(raw: string): { minPlayers: number; maxPlayers: number } {
  const text = raw.trim();
  if (text === '') return { minPlayers: 1, maxPlayers: 1 };
  const range = text.match(/^(\d+)\s*[-:]\s*(\d+)$/);
  if (range) {
    const min = Math.max(1, Number.parseInt(range[1] ?? '1', 10) || 1);
    const max = Math.max(min, Number.parseInt(range[2] ?? '1', 10) || min);
    return { minPlayers: min, maxPlayers: max };
  }
  const exact = Math.max(1, Number.parseInt(text, 10) || 1);
  return { minPlayers: exact, maxPlayers: exact };
}

/**
 * The task's size lives in the tags now, not its own column: a tag that is just a count (`2`) or a
 * range (`2-4`) sets the group size, and the remaining tags are real categories. A task with no such
 * tag is solo (1/1). The size tag is language-neutral, so only its `cs` part is inspected.
 */
function splitSizeTag(cells: readonly string[]): { size: string; categoryCells: string[] } {
  let size = '';
  const categoryCells: string[] = [];
  for (const cell of cells) {
    const cs = (cell.split('|')[0] ?? '').trim();
    if (size === '' && /^\d+([-:]\d+)?$/.test(cs)) size = cs;
    else categoryCells.push(cell);
  }
  return { size, categoryCells };
}

export function parseTasks(tsv: string): ParsedTask[] {
  return dataRows(tsv, 2)
    .map((cells) => {
      const [name = '', description = '', difficulty = '', ...tagCells] = cells;
      const { size, categoryCells } = splitSizeTag(tagCells);
      return {
        name: parseLocalized(name),
        description: parseLocalized(description),
        difficulty: clampDifficulty(difficulty),
        ...parseGroupSize(size),
        categories: parseTags(categoryCells),
      };
    })
    .filter((task) => task.name.cs.length > 0);
}

/** The form column's words, in any of the app's languages, compared in lower case. */
const REWARD_FORMS: Readonly<Record<string, RewardForm>> = {
  odměna: 'reward',
  reward: 'reward',
  belohnung: 'reward',
  'trest pro někoho': 'punish_someone',
  'punish someone': 'punish_someone',
  'strafe für jemanden': 'punish_someone',
  punish_someone: 'punish_someone',
  'trest pro všechny': 'punish_all',
  'punish everyone': 'punish_all',
  'strafe für alle': 'punish_all',
  punish_all: 'punish_all',
};

/** The form named in a cell, written in one language or as `cs|en|de`; a plain reward otherwise. */
function parseRewardForm(cell: string): RewardForm {
  for (const word of cell.split('|')) {
    const form = REWARD_FORMS[word.trim().toLowerCase()];
    if (form !== undefined) return form;
  }
  return 'reward';
}

/**
 * Target counts implied by a reward's form: only "punish someone" needs exactly one
 * target picked at purchase; a plain reward and "punish all" carry none. Shared by the
 * importer and the admin reward editor so both stay in step (spec 9.3).
 */
export function defaultTargets(form: RewardForm): { minTargets: number; maxTargets: number } {
  return form === 'punish_someone'
    ? { minTargets: 1, maxTargets: 1 }
    : { minTargets: 0, maxTargets: 0 };
}

/**
 * The targets a reward takes: those its row asks for, else what an existing "punish someone" reward
 * has, else the form's default. Shared by the group's and the library's import.
 */
export function importedTargets(
  reward: ParsedReward,
  current?: { readonly form: RewardForm } & TargetRange,
): TargetRange {
  if (reward.form !== 'punish_someone') return defaultTargets(reward.form);
  if (reward.targets !== null) return reward.targets;
  if (current?.form === 'punish_someone') {
    return { minTargets: current.minTargets, maxTargets: current.maxTargets };
  }
  return defaultTargets(reward.form);
}

function parseTargets(form: RewardForm, raw: string): TargetRange | null {
  if (form !== 'punish_someone' || raw.trim() === '') return null;
  const { minPlayers, maxPlayers } = parseGroupSize(raw);
  return { minTargets: minPlayers, maxTargets: maxPlayers };
}

export function parseRewards(tsv: string): ParsedReward[] {
  return dataRows(tsv, 2)
    .map((cells) => {
      // A reward carries no category tags: its form is its category (spec 9.3).
      const [name = '', description = '', price = '', formCell = '', targets = ''] = cells;
      const form = parseRewardForm(formCell);
      return {
        name: parseLocalized(name),
        description: parseLocalized(description),
        price: Math.max(0, Math.round(parseNumber(price) ?? 0)),
        form,
        targets: parseTargets(form, targets),
      };
    })
    .filter((reward) => reward.name.cs.length > 0);
}

/**
 * Split parsed rows into new vs. existing by their Czech name (the row identity) — drives the
 * import preview (spec 10). `existingNames` holds the `name.cs` of the current catalog.
 */
export function splitByName<P extends { readonly name: LocalizedText }>(
  parsed: readonly P[],
  existingNames: ReadonlySet<string>,
): { toCreate: readonly P[]; toUpdate: readonly P[] } {
  const toCreate: P[] = [];
  const toUpdate: P[] = [];
  for (const item of parsed) {
    (existingNames.has(item.name.cs) ? toUpdate : toCreate).push(item);
  }
  return { toCreate, toUpdate };
}

export async function applyTaskImport(
  db: Firestore,
  t: string,
  parsed: readonly ParsedTask[],
): Promise<{ created: number; updated: number }> {
  const snap = await getDocs(tasksCol(db, t));
  const existing = new Map<string, StoredTask>();
  for (const docSnap of snap.docs) {
    const parsedDoc = parseTaskDoc(docSnap.id, docSnap.data());
    if (parsedDoc) existing.set(parsedDoc.name.cs, parsedDoc);
  }

  const writes: BatchWrite[] = [];
  let created = 0;
  let updated = 0;
  for (const task of parsed) {
    const coinReward = deriveReward(task.difficulty);
    const match = existing.get(task.name.cs);
    if (match) {
      const next = {
        name: task.name,
        description: task.description,
        categories: task.categories,
        difficulty: task.difficulty,
        minPlayers: task.minPlayers,
        maxPlayers: task.maxPlayers,
        coinReward: match.manualCoins ? match.coinReward : coinReward,
      };
      // A copy from the library that the import changes counts as edited in the group (spec 4).
      const modified = editMarksModified(match, next);
      writes.push((batch) => batch.update(taskDoc(db, t, match.id), { ...next, modified }));
      updated += 1;
    } else {
      writes.push((batch) =>
        batch.set(doc(tasksCol(db, t)), {
          ...task,
          coinReward,
          usedByPlayerIds: [],
          active: true,
          manualCoins: false,
          ...OWN_ITEM,
        }),
      );
      created += 1;
    }
  }
  await commitInBatches(db, writes);
  return { created, updated };
}

export async function applyRewardImport(
  db: Firestore,
  t: string,
  parsed: readonly ParsedReward[],
): Promise<{ created: number; updated: number }> {
  const snap = await getDocs(rewardsCol(db, t));
  const existing = new Map<string, Reward>();
  for (const docSnap of snap.docs) {
    const reward = parseReward(docSnap.id, docSnap.data());
    if (reward) existing.set(reward.name.cs, reward);
  }

  const writes: BatchWrite[] = [];
  let created = 0;
  let updated = 0;
  for (const reward of parsed) {
    const match = existing.get(reward.name.cs);
    if (match !== undefined) {
      // A re-import no longer manages tags (the form is the tag), so existing `categories` are left
      // untouched rather than cleared.
      const next = {
        name: reward.name,
        description: reward.description,
        categories: match.categories,
        price: reward.price,
        form: reward.form,
        ...importedTargets(reward, match),
      };
      const modified = editMarksModified(match, next);
      const { categories: _kept, ...fields } = next;
      writes.push((batch) => batch.update(rewardDoc(db, t, match.id), { ...fields, modified }));
      updated += 1;
    } else {
      const { targets: _row, ...fields } = reward;
      writes.push((batch) =>
        batch.set(doc(rewardsCol(db, t)), {
          ...fields,
          categories: [],
          ...importedTargets(reward),
          // Exclusivity is inherent to the auction (one winner per reward per day), so it is always on.
          exclusivePerDay: true,
          active: true,
          ...OWN_ITEM,
        }),
      );
      created += 1;
    }
  }
  await commitInBatches(db, writes);
  return { created, updated };
}
