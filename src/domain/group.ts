import { err, ok, type Result } from '../lib/result';

import type { DomainError } from './errors';

/**
 * Founding a group (spec 2): the app owner names it, picks its slug (the doc id and the address of
 * its invite links) and its group code, and sets the knobs an organizer tunes later. The group
 * starts hidden, at its first round, and nobody is in it until an invite or the code lets them in.
 */
export interface GroupSettings {
  readonly startingCoins: number;
  readonly failPenalty: number;
  readonly noPickPenalty: number;
  readonly allowNegativeBalance: boolean;
  readonly maxActiveRewardsPerPlayer: number;
  readonly maxActivePunishesPerPlayer: number;
  readonly publicProfiles: boolean;
  readonly allowTaskSwitch: boolean;
  /** Coins for a player whose proposal the organizer approves (spec 5); 0 pays nothing. */
  readonly proposalReward: number;
}

/** What a new group starts with until its organizer says otherwise. */
export const DEFAULT_GROUP_SETTINGS: GroupSettings = {
  startingCoins: 100,
  failPenalty: 50,
  noPickPenalty: 30,
  allowNegativeBalance: true,
  maxActiveRewardsPerPlayer: 1,
  maxActivePunishesPerPlayer: 1,
  publicProfiles: false,
  allowTaskSwitch: true,
  proposalReward: 0,
};

/**
 * Just the settings out of anything that carries them, such as another group's document a new
 * group copies (spec 4).
 */
export const groupSettingsOf = (source: GroupSettings): GroupSettings => ({
  startingCoins: source.startingCoins,
  failPenalty: source.failPenalty,
  noPickPenalty: source.noPickPenalty,
  allowNegativeBalance: source.allowNegativeBalance,
  maxActiveRewardsPerPlayer: source.maxActiveRewardsPerPlayer,
  maxActivePunishesPerPlayer: source.maxActivePunishesPerPlayer,
  publicProfiles: source.publicProfiles,
  allowTaskSwitch: source.allowTaskSwitch,
  proposalReward: source.proposalReward,
});

export const MAX_GROUP_NAME_LENGTH = 80;
export const MAX_SLUG_LENGTH = 40;
export const MIN_GROUP_CODE_LENGTH = 4;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const GROUP_CODE = /^[A-Z0-9]+$/;
const COMBINING_MARKS = /\p{M}/gu;
const EDGE_DASHES = /^-+|-+$/g;

/** A slug from a group's name: no diacritics, lower case, dashes between words, at most 40 long. */
export function slugify(name: string): string {
  const dashed = name
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(EDGE_DASHES, '');
  return dashed.slice(0, MAX_SLUG_LENGTH).replace(EDGE_DASHES, '');
}

export const isValidSlug = (slug: string): boolean =>
  slug.length <= MAX_SLUG_LENGTH && SLUG.test(slug);

/** The group code as players type it: capitals, no surrounding spaces. */
export const normalizeGroupCode = (code: string): string => code.trim().toUpperCase();

/** A usable group code: letters and digits only, at least four of them. Returns it normalized. */
export function validateGroupCode(code: string): Result<string, DomainError> {
  const normalized = normalizeGroupCode(code);
  if (normalized.length < MIN_GROUP_CODE_LENGTH) {
    return err({ code: 'GROUP_CODE_TOO_SHORT', min: MIN_GROUP_CODE_LENGTH });
  }
  if (!GROUP_CODE.test(normalized)) return err({ code: 'GROUP_CODE_INVALID' });
  return ok(normalized);
}

const NUMBER_FIELDS = [
  'startingCoins',
  'failPenalty',
  'noPickPenalty',
  'maxActiveRewardsPerPlayer',
  'maxActivePunishesPerPlayer',
  'proposalReward',
] as const;

/** Every amount and limit a whole number, none below zero. */
export function validateGroupSettings(settings: GroupSettings): Result<GroupSettings, DomainError> {
  const valid = NUMBER_FIELDS.every(
    (field) => Number.isInteger(settings[field]) && settings[field] >= 0,
  );
  return valid ? ok(settings) : err({ code: 'GROUP_SETTINGS_INVALID' });
}

export interface GroupDraft {
  readonly terms?: string;
  readonly name: string;
  readonly slug: string;
  readonly playerCode: string;
  readonly settings: GroupSettings;
}

/**
 * Checks a new group before it is written (spec 2): a name, a well-formed slug nobody has taken
 * (`takenSlugs`, the groups that already exist), a usable code and sane settings. Returns the draft
 * trimmed and normalized, ready to store.
 */
export function validateGroupDraft(
  draft: GroupDraft,
  takenSlugs: readonly string[],
): Result<GroupDraft, DomainError> {
  const name = draft.name.trim();
  if (name.length === 0) return err({ code: 'GROUP_NAME_REQUIRED' });
  if (name.length > MAX_GROUP_NAME_LENGTH) {
    return err({ code: 'GROUP_NAME_TOO_LONG', max: MAX_GROUP_NAME_LENGTH });
  }
  const slug = draft.slug.trim();
  if (!isValidSlug(slug)) return err({ code: 'GROUP_SLUG_INVALID' });
  if (takenSlugs.includes(slug)) return err({ code: 'GROUP_SLUG_TAKEN' });
  const playerCode = validateGroupCode(draft.playerCode);
  if (!playerCode.ok) return playerCode;
  const settings = validateGroupSettings(draft.settings);
  if (!settings.ok) return settings;
  return ok({
    ...(draft.terms?.trim() ? { terms: draft.terms.trim() } : {}),
    name,
    slug,
    playerCode: playerCode.value,
    settings: settings.value,
  });
}

/**
 * What a group being founded is still to receive (spec 4): the library items picked for it, or the
 * group it copies. It lives on the group doc until everything is in, so founding that broke off
 * halfway can be finished from any device; nobody can join the group meanwhile.
 */
export interface GroupSetup {
  readonly copyFrom: string | null;
  readonly taskIds: readonly string[];
  readonly rewardIds: readonly string[];
}

/** The group document a new group starts as: hidden, first round, open to nothing yet. */
export interface NewGroup extends GroupSettings {
  readonly terms?: string;
  readonly termsVersion?: number;
  readonly name: string;
  readonly slug: string;
  readonly archived: true;
  readonly currentDay: 1;
  readonly dayLocked: false;
  readonly memberEpoch: 0;
  readonly nextDayCategories: readonly string[];
  readonly currentDayCategories: readonly string[];
  readonly setup: GroupSetup;
}

export function newGroup(draft: GroupDraft, setup: GroupSetup): NewGroup {
  return {
    name: draft.name,
    ...(draft.terms ? { terms: draft.terms, termsVersion: 1 } : {}),
    slug: draft.slug,
    ...groupSettingsOf(draft.settings),
    archived: true,
    currentDay: 1,
    dayLocked: false,
    memberEpoch: 0,
    nextDayCategories: [],
    currentDayCategories: [],
    setup,
  };
}
