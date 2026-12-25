import type { DocumentData } from 'firebase/firestore';
import { z } from 'zod';

import type { TurnusSettings } from '../../domain/types';

import { parseDoc, zDay, zTurnusId } from './shared';

/**
 * The full turnus document (spec 4) — a superset of the pure-logic `TurnusSettings`.
 * Codes live in `private/config` (rules only); the day is frozen for evaluation by the
 * `dayLocked` boolean an admin flips (there is no clock-based lock).
 */
export const turnusSchema = z.object({
  id: zTurnusId,
  terms: z.string().optional(),
  termsVersion: z.number().int().nonnegative().optional(),
  name: z.string(),
  slug: z.string(),
  currentDay: zDay,
  archived: z.boolean(),
  startingCoins: z.number(),
  failPenalty: z.number(),
  allowNegativeBalance: z.boolean(),
  maxActiveRewardsPerPlayer: z.number(),
  maxActivePunishesPerPlayer: z.number(),
  noPickPenalty: z.number(),
  dayLocked: z.boolean(),
  // When on, a turnus reveals every player's stats/history to the group (spec, "Not yet built" #1).
  // Defaulted so turnus docs written before this field still parse (they read as private).
  publicProfiles: z.boolean().default(false),
  // Whether a player holding a task this round may swap it (spec 7). Defaulted on, the behaviour
  // before the setting existed, so older turnus docs keep working.
  allowTaskSwitch: z.boolean().default(true),
  // Coins for an approved proposal (spec 5). Older turnus docs pay nothing.
  proposalReward: z.number().int().nonnegative().default(0),
  // The membership generation (spec 3): resetting the group code moves it on, and a membership
  // from an earlier one no longer counts. Turnus docs from before it read as generation 0.
  memberEpoch: z.number().int().nonnegative().default(0),
  nextDayCategories: z.array(z.string()).readonly(),
  currentDayCategories: z.array(z.string()).readonly(),
  // What a group being founded is still to receive (spec 4); null once it is all in, and on every
  // group from before the founding wizard.
  setup: z
    .object({
      copyFrom: z.string().nullable(),
      taskIds: z.array(z.string()).readonly(),
      rewardIds: z.array(z.string()).readonly(),
    })
    .nullable()
    .default(null),
});

export type Turnus = z.infer<typeof turnusSchema>;

/** The subset the pure game logic consumes (spec 6). */
export function toTurnusSettings(t: Turnus): TurnusSettings {
  return {
    currentDay: t.currentDay,
    startingCoins: t.startingCoins,
    failPenalty: t.failPenalty,
    allowNegativeBalance: t.allowNegativeBalance,
    maxActiveRewardsPerPlayer: t.maxActiveRewardsPerPlayer,
    maxActivePunishesPerPlayer: t.maxActivePunishesPerPlayer,
    noPickPenalty: t.noPickPenalty,
    nextDayCategories: t.nextDayCategories,
    currentDayCategories: t.currentDayCategories,
    dayLocked: t.dayLocked,
    allowTaskSwitch: t.allowTaskSwitch,
  };
}

export const parseTurnus = (id: string, data: DocumentData): Turnus | null =>
  parseDoc(turnusSchema, 'turnus', id, data);

/**
 * The owner's own role doc — the only membership doc a client may read (spec 4). It mirrors the
 * members doc, the generation it joined in included (none, from before generations, reads as 0).
 */
export const roleSchema = z.object({
  role: z.enum(['player', 'admin']),
  epoch: z.number().int().nonnegative().default(0),
});
export type Role = z.infer<typeof roleSchema>['role'];
export type Membership = z.infer<typeof roleSchema>;

export const parseMembership = (id: string, data: DocumentData): Membership | null =>
  parseDoc(roleSchema, 'role', id, data);

/**
 * What a device's membership is worth now: its role while it belongs to the turnus's current
 * generation, `stale` once a code reset has left it behind (the device needs the new code), `none`
 * if it never joined.
 */
export type MembershipStatus =
  | { readonly status: 'member'; readonly role: Role }
  | { readonly status: 'stale' }
  | { readonly status: 'none' };

export function membershipStatus(
  membership: Membership | null,
  memberEpoch: number,
): MembershipStatus {
  if (membership === null) return { status: 'none' };
  return membership.epoch === memberEpoch
    ? { status: 'member', role: membership.role }
    : { status: 'stale' };
}
