import { type FormEvent, useState } from 'react';

import { db } from '../../../data/firebase';
import type { Turnus } from '../../../data/schemas/turnus';
import { updateTurnusSettings } from '../../../data/turnusAdmin';
import { validateGroupSettings } from '../../../domain/group';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Dialog } from '../../../ui/Dialog';
import { FormError } from '../../../ui/FormError';

import { SettingsFields } from './SettingsFields';
import { fromSettingsForm, type SettingsForm, toSettingsForm } from './settingsForm';

/**
 * Admin form for the turnus game parameters (spec 9.4). Identity, the round counter and the day
 * lock are edited by their own actions, so only the tunable knobs live here; the rules already limit
 * a turnus update to its admin, so this is plain UI over `updateTurnusSettings`.
 */
export function TurnusSettingsDialog({
  turnus,
  turnusId,
  onClose,
}: {
  turnus: Turnus;
  turnusId: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [form, setForm] = useState<SettingsForm>(() => toSettingsForm(turnus));
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    const settings = validateGroupSettings(fromSettingsForm(form));
    if (!settings.ok) {
      setError(t('turnusSettings.invalid'));
      return;
    }
    void updateTurnusSettings(db, turnusId, settings.value);
    onClose();
  };

  return (
    <Dialog open onClose={onClose} title={t('turnusSettings.title')}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <SettingsFields form={form} onChange={setForm} />
        <FormError message={error} />
        <Button type="submit">{t('turnusSettings.save')}</Button>
      </form>
    </Dialog>
  );
}
