import { type FormEvent, useState } from 'react';

import { db } from '../../../data/firebase';
import { createPlayer } from '../../../data/transactions/createPlayer';
import { isNameTaken } from '../../../domain/playerName';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { TextInput } from '../../../ui/TextInput';
import { useGoBack } from '../../../ui/useGoBack';
import { usePlayers, useSession } from '../../session';

const BACK = '/players';

/**
 * "Nový hráč" (spec 9.1): a name and a 4-digit recovery PIN, created as pending until an organizer
 * approves it. The name must not be one another character of the group already has, approved or
 * waiting.
 */
export function CreatePlayerScreen() {
  const { t } = useTranslation();
  const { uid, turnus } = useSession();
  const playersState = usePlayers();
  const goBack = useGoBack(BACK);
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (uid === null || turnus === null || busy) return;
    if (name.trim().length === 0) {
      setError(t('players.invalidName'));
      return;
    }
    if (isNameTaken(name, playersState.status === 'ready' ? playersState.data : [])) {
      setError(t('players.nameTaken'));
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setError(t('players.invalidPin'));
      return;
    }
    setBusy(true);
    setError(null);
    const result = await createPlayer(db, turnus.id, name.trim(), pin, uid);
    setBusy(false);
    if (result.ok) goBack();
    else setError(t('entry.offline'));
  };

  return (
    <SubScreen title={t('players.createTitle')} backTo={BACK}>
      <Card>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <TextInput
            label={t('players.nameLabel')}
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoFocus
          />
          <TextInput
            label={t('players.pinLabel')}
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
          />
          <FormError message={error} />
          <Button type="submit" disabled={busy}>
            {t('players.createSubmit')}
          </Button>
        </form>
      </Card>
    </SubScreen>
  );
}
