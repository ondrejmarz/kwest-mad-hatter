import { type FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { db } from '../../data/firebase';
import { changeOwnPin } from '../../data/transactions/changeOwnPin';
import { setPlayerPin } from '../../data/transactions/setPlayerPin';
import type { Player } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { FormError } from '../../ui/FormError';
import { SubScreen } from '../../ui/SubScreen';
import { TextInput } from '../../ui/TextInput';
import { useGoBack } from '../../ui/useGoBack';
import { useMyPlayer, usePlayers, useSession } from '../session';

const BACK = '/profile';
const PIN = /^\d{4}$/;

/**
 * "Změnit PIN" from the profile's "Postava" (spec 3b), on a screen of its own: the current PIN,
 * checked by the rules, then the new one twice. A forgotten PIN is the organizer's to replace. An
 * organizer may set any PIN anyway, so on their device the current one isn't asked for (the rules
 * would let it pass unchecked). A device without a character has nothing to change and goes back.
 */
export function ChangePinScreen() {
  const { t } = useTranslation();
  const players = usePlayers();
  const myPlayer = useMyPlayer();
  if (players.status !== 'loading' && myPlayer === null) return <Navigate to={BACK} replace />;
  return (
    <SubScreen title={t('profile.changePin')} backTo={BACK} loading={myPlayer === null}>
      {myPlayer !== null && <ChangePinForm player={myPlayer} />}
    </SubScreen>
  );
}

function ChangePinForm({ player }: { player: Player }) {
  const { t } = useTranslation();
  const { uid, turnus, role } = useSession();
  const goBack = useGoBack(BACK);
  const admin = role === 'admin';
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (uid === null || turnus === null || busy) return;
    if (!PIN.test(next)) {
      setError(t('players.invalidPin'));
      return;
    }
    if (next !== repeat) {
      setError(t('profile.pinMismatch'));
      return;
    }
    setBusy(true);
    setError(null);
    const result = admin
      ? await setPlayerPin(db, turnus.id, player.id, next)
      : await changeOwnPin(db, turnus.id, player.id, uid, current, next);
    setBusy(false);
    if (result.ok) setDone(true);
    else
      setError(t(result.error.code === 'WRONG_PIN' ? 'profile.wrongCurrentPin' : 'entry.offline'));
  };

  const pinField = {
    inputMode: 'numeric' as const,
    maxLength: 4,
    autoComplete: 'off',
  };

  if (done) {
    return (
      <Card className="flex flex-col gap-3">
        <p className="text-sm text-content-muted">{t('profile.pinChanged')}</p>
        <Button onClick={goBack}>{t('common.done')}</Button>
      </Card>
    );
  }

  return (
    <Card>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <p className="text-sm text-content-muted">
          {t(admin ? 'profile.changePinAdminHint' : 'profile.changePinHint')}
        </p>
        {!admin && (
          <TextInput
            label={t('profile.currentPin')}
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
            autoFocus
            {...pinField}
          />
        )}
        <TextInput
          label={t('profile.newPin')}
          value={next}
          onChange={(event) => setNext(event.target.value)}
          autoFocus={admin}
          {...pinField}
        />
        <TextInput
          label={t('profile.repeatPin')}
          value={repeat}
          onChange={(event) => setRepeat(event.target.value)}
          {...pinField}
        />
        <FormError message={error} />
        <Button
          type="submit"
          disabled={busy || (!admin && !PIN.test(current)) || next.length === 0}
        >
          {t('profile.changePinSubmit')}
        </Button>
      </form>
    </Card>
  );
}
