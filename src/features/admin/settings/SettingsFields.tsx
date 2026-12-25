import { useTranslation } from '../../../i18n/LocaleProvider';
import { Checkbox } from '../../../ui/Checkbox';
import { TextInput } from '../../../ui/TextInput';

import type { SettingsForm } from './settingsForm';

/**
 * The fields of the group settings (spec 9.4): coins, penalties, limits, the coins for an approved
 * proposal (spec 5) and the switches. Shared by
 * the organizer's "Nastavení turnusu" and the owner's new group, each with its own submit.
 */
export function SettingsFields({
  form,
  onChange,
}: {
  form: SettingsForm;
  onChange: (form: SettingsForm) => void;
}) {
  const { t } = useTranslation();
  const set = <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]): void =>
    onChange({ ...form, [key]: value });

  return (
    <>
      <TextInput
        label={t('turnusSettings.startingCoins')}
        value={form.startingCoins}
        onChange={(event) => set('startingCoins', event.target.value)}
        inputMode="numeric"
      />
      <div className="flex gap-2">
        <TextInput
          label={t('turnusSettings.failPenalty')}
          value={form.failPenalty}
          onChange={(event) => set('failPenalty', event.target.value)}
          inputMode="numeric"
        />
        <TextInput
          label={t('turnusSettings.noPickPenalty')}
          value={form.noPickPenalty}
          onChange={(event) => set('noPickPenalty', event.target.value)}
          inputMode="numeric"
        />
      </div>
      {/* The limits' labels are whole sentences, so each field has a row of its own. */}
      <TextInput
        label={t('turnusSettings.maxRewards')}
        value={form.maxActiveRewardsPerPlayer}
        onChange={(event) => set('maxActiveRewardsPerPlayer', event.target.value)}
        inputMode="numeric"
      />
      <TextInput
        label={t('turnusSettings.maxPunishes')}
        value={form.maxActivePunishesPerPlayer}
        onChange={(event) => set('maxActivePunishesPerPlayer', event.target.value)}
        inputMode="numeric"
      />
      <TextInput
        label={t('turnusSettings.proposalReward')}
        value={form.proposalReward}
        onChange={(event) => set('proposalReward', event.target.value)}
        inputMode="numeric"
      />
      <Checkbox
        label={t('turnusSettings.allowNegative')}
        checked={form.allowNegativeBalance}
        onChange={(checked) => set('allowNegativeBalance', checked)}
      />
      <Checkbox
        label={t('turnusSettings.allowTaskSwitch')}
        checked={form.allowTaskSwitch}
        onChange={(checked) => set('allowTaskSwitch', checked)}
      />
      <Checkbox
        label={t('turnusSettings.publicProfiles')}
        checked={form.publicProfiles}
        onChange={(checked) => set('publicProfiles', checked)}
      />
    </>
  );
}
