import type { GroupSettings } from '../../../domain/group';

/**
 * The group settings as their form edits them (spec 9.4): the numbers as typed, the switches as
 * they are. Shared by the organizer's settings and the owner's new group.
 */
export interface SettingsForm {
  readonly startingCoins: string;
  readonly failPenalty: string;
  readonly noPickPenalty: string;
  readonly maxActiveRewardsPerPlayer: string;
  readonly maxActivePunishesPerPlayer: string;
  readonly proposalReward: string;
  readonly allowNegativeBalance: boolean;
  readonly publicProfiles: boolean;
  readonly allowTaskSwitch: boolean;
}

export const toSettingsForm = (settings: GroupSettings): SettingsForm => ({
  startingCoins: String(settings.startingCoins),
  failPenalty: String(settings.failPenalty),
  noPickPenalty: String(settings.noPickPenalty),
  maxActiveRewardsPerPlayer: String(settings.maxActiveRewardsPerPlayer),
  maxActivePunishesPerPlayer: String(settings.maxActivePunishesPerPlayer),
  proposalReward: String(settings.proposalReward),
  allowNegativeBalance: settings.allowNegativeBalance,
  publicProfiles: settings.publicProfiles,
  allowTaskSwitch: settings.allowTaskSwitch,
});

// An empty field is no number (`Number('')` would read it as 0).
const toNumber = (typed: string): number => (typed.trim() === '' ? Number.NaN : Number(typed));

/** The settings the form holds; `validateGroupSettings` then says whether they are usable. */
export const fromSettingsForm = (form: SettingsForm): GroupSettings => ({
  startingCoins: toNumber(form.startingCoins),
  failPenalty: toNumber(form.failPenalty),
  noPickPenalty: toNumber(form.noPickPenalty),
  maxActiveRewardsPerPlayer: toNumber(form.maxActiveRewardsPerPlayer),
  maxActivePunishesPerPlayer: toNumber(form.maxActivePunishesPerPlayer),
  proposalReward: toNumber(form.proposalReward),
  allowNegativeBalance: form.allowNegativeBalance,
  publicProfiles: form.publicProfiles,
  allowTaskSwitch: form.allowTaskSwitch,
});
