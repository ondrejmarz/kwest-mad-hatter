import { describe, expect, it } from 'vitest';

import { DEFAULT_GROUP_SETTINGS, validateGroupSettings } from '../../../domain/group';

import { fromSettingsForm, toSettingsForm } from './settingsForm';

describe('the settings form', () => {
  it('round-trips the settings', () => {
    expect(fromSettingsForm(toSettingsForm(DEFAULT_GROUP_SETTINGS))).toEqual(
      DEFAULT_GROUP_SETTINGS,
    );
  });

  it('reads a cleared field as no number, not as zero', () => {
    const form = { ...toSettingsForm(DEFAULT_GROUP_SETTINGS), failPenalty: ' ' };
    expect(validateGroupSettings(fromSettingsForm(form)).ok).toBe(false);
  });

  it('keeps a typed number with spaces around it', () => {
    const form = { ...toSettingsForm(DEFAULT_GROUP_SETTINGS), startingCoins: ' 250 ' };
    expect(fromSettingsForm(form).startingCoins).toBe(250);
  });
});
