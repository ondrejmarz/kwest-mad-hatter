import { type FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { db } from '../../../data/firebase';
import type { Turnus } from '../../../data/schemas/turnus';
import { updateTurnusSettings } from '../../../data/turnusAdmin';
import { validateGroupSettings } from '../../../domain/group';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { useSession, useTurnus } from '../../session';
import { SettingsFields } from '../settings/SettingsFields';
import { fromSettingsForm, type SettingsForm, toSettingsForm } from '../settings/settingsForm';
import { TermsField } from '../settings/TermsField';

const BACK = '/profile';

/** "Nastavení skupiny" (`/profile/settings`): the group's game parameters (spec 9.4). */
export function GroupSettingsScreen() {
  const { t } = useTranslation();
  const { role } = useSession();
  const turnusState = useTurnus();
  if (role !== 'admin') return <Navigate to={BACK} replace />;
  const group = turnusState.status === 'ready' ? turnusState.data : null;
  return (
    <SubScreen title={t('turnusSettings.title')} backTo={BACK} loading={group === null}>
      {group !== null && (
        <Card>
          <SettingsForm group={group} />
        </Card>
      )}
    </SubScreen>
  );
}

/**
 * The tunable knobs only: identity, the round counter and the round lock are edited by their own
 * actions. The rules already limit a group update to its organizers, so this is plain UI over
 * `updateTurnusSettings`; like the catalog editors, it saves to the local cache and syncs once online.
 */
function SettingsForm({ group }: { group: Turnus }) {
  const { t } = useTranslation();
  const goBack = useGoBack(BACK);
  const [form, setForm] = useState<SettingsForm>(() => toSettingsForm(group));
  const [original] = useState(group.terms ?? '');
  const [terms, setTerms] = useState(original);
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    const settings = validateGroupSettings(fromSettingsForm(form));
    if (!settings.ok) {
      setError(t('turnusSettings.invalid'));
      return;
    }
    void updateTurnusSettings(
      db,
      group.id,
      settings.value,
      terms.trim() === original ? undefined : terms.trim(),
    );
    goBack();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <SettingsFields form={form} onChange={setForm} />
      <TermsField value={terms} onChange={setTerms} />
      <FormError message={error} />
      <Button type="submit">{t('turnusSettings.save')}</Button>
    </form>
  );
}
