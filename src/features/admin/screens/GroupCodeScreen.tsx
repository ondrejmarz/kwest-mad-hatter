import { type FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { db } from '../../../data/firebase';
import { resetGroupCode } from '../../../data/transactions/resetGroupCode';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { TextInput } from '../../../ui/TextInput';
import { useGoBack } from '../../../ui/useGoBack';
import { useSession } from '../../session';

const BACK = '/profile';

// No 0/O or 1/I, so a code read out loud or off a screen is typed right.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MIN_LENGTH = 4;

function suggestCode(): string {
  return Array.from(
    { length: 6 },
    () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)],
  ).join('');
}

/** "Změnit kód skupiny" (`/profile/group-code`). */
export function GroupCodeScreen() {
  const { t } = useTranslation();
  const { role } = useSession();
  if (role !== 'admin') return <Navigate to={BACK} replace />;
  return (
    <SubScreen title={t('admin.resetCode')} backTo={BACK}>
      <Card>
        <GroupCodeForm />
      </Card>
    </SubScreen>
  );
}

/**
 * Reset the group code (spec 3, 11): a new code for joining, and every other device, organizers'
 * too, is signed out of the group until it enters it (`resetGroupCode`). Characters stay with
 * their devices; the organizer code stays. Starts from a suggested code, in capitals like the
 * join field types them, and ends by showing the code to pass on.
 */
function GroupCodeForm() {
  const { t } = useTranslation();
  const goBack = useGoBack(BACK);
  const { uid, turnus } = useSession();
  const [code, setCode] = useState(suggestCode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (uid === null || turnus === null || busy) return;
    const next = code.trim().toUpperCase();
    if (next.length < MIN_LENGTH) {
      setError(t('admin.codeTooShort', { min: MIN_LENGTH }));
      return;
    }
    setBusy(true);
    setError(null);
    const result = await resetGroupCode(db, turnus.id, uid, next);
    setBusy(false);
    if (result.ok) setDone(next);
    else setError(t('entry.offline'));
  };

  return done !== null ? (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-content-muted">{t('admin.resetCodeDone')}</p>
      <p className="rounded-inner bg-surface px-4 py-3 text-center font-mono text-2xl font-semibold tracking-widest text-content">
        {done}
      </p>
      <Button onClick={goBack}>{t('common.done')}</Button>
    </div>
  ) : (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <p className="text-sm text-content-muted">{t('admin.resetCodeHint')}</p>
      <TextInput
        label={t('admin.newCodeLabel')}
        value={code}
        onChange={(event) => setCode(event.target.value.toUpperCase())}
        autoCapitalize="characters"
        autoComplete="off"
      />
      <FormError message={error} />
      <Button type="submit" variant="danger" disabled={busy || code.trim().length === 0}>
        {t('admin.resetCodeSubmit')}
      </Button>
    </form>
  );
}
