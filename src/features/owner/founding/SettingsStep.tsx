import { type FormEvent, useState } from 'react';

import { validateGroupSettings } from '../../../domain/group';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { FormError } from '../../../ui/FormError';
import { MenuRow } from '../../../ui/MenuRow';
import { SettingsFields } from '../../admin/settings/SettingsFields';
import { fromSettingsForm } from '../../admin/settings/settingsForm';

import type { WizardState } from './wizardState';

/**
 * "Nastavení" (spec 4): the group settings, preset to the defaults. Above them the other way to
 * found a group: copying one that exists, its settings, tasks and rewards.
 */
export function SettingsStep({
  state,
  onChange,
  onCopy,
  onNext,
}: {
  state: WizardState;
  onChange: (patch: Partial<WizardState>) => void;
  onCopy: () => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);

  const next = (event: FormEvent): void => {
    event.preventDefault();
    if (!validateGroupSettings(fromSettingsForm(state.settings)).ok) {
      setError(t('turnusSettings.invalid'));
      return;
    }
    setError(null);
    onNext();
  };

  return (
    <>
      <div className="rounded-card border border-border bg-surface-raised">
        <MenuRow icon="groups" label={t('founding.copyFrom')} chevron onClick={onCopy} />
      </div>
      <Card>
        <form onSubmit={next} className="flex flex-col gap-3">
          <SettingsFields form={state.settings} onChange={(settings) => onChange({ settings })} />
          <FormError message={error} />
          <Button type="submit">{t('founding.next')}</Button>
        </form>
      </Card>
    </>
  );
}
