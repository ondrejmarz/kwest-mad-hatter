import { type FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { db } from '../../../data/firebase';
import { claimPlayer } from '../../../data/transactions/claimPlayer';
import type { Player } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { TextInput } from '../../../ui/TextInput';
import { useGoBack } from '../../../ui/useGoBack';
import { useRoutePlayer, useSession } from '../../session';

const BACK = '/players';
const PIN = /^\d{4}$/;

/**
 * "Přihlásit se k postavě" (spec 9.1): the character's 4-digit PIN, the same whether it is the first
 * claim or moving the character to this device. A device holds one character, so taking this one
 * lets go of the previous.
 */
export function ClaimPlayerScreen() {
  const { t } = useTranslation();
  const { uid } = useSession();
  const { loading, player } = useRoutePlayer();
  const gone =
    !loading &&
    (player === null ||
      player.status !== 'approved' ||
      (uid !== null && player.ownerUids.includes(uid)));
  if (gone) return <Navigate to={BACK} replace />;
  return (
    <SubScreen title={t('playerActions.claim')} backTo={BACK} loading={player === null}>
      {player !== null && <ClaimForm player={player} />}
    </SubScreen>
  );
}

function ClaimForm({ player }: { player: Player }) {
  const { t } = useTranslation();
  const { uid, turnus } = useSession();
  const goBack = useGoBack(BACK);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (uid === null || turnus === null || busy || !PIN.test(pin)) return;
    setBusy(true);
    setError(null);
    const result = await claimPlayer(db, turnus.id, player.id, uid, pin);
    setBusy(false);
    if (result.ok) goBack();
    else if (result.error.code === 'REQUIRES_ONLINE') setError(t('entry.offline'));
    else setError(t('players.wrongPin'));
  };

  return (
    <Card>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <p className="text-sm text-content-muted">
          {t('players.claimHint', { name: player.name })}
        </p>
        <TextInput
          label={t('players.pinLabel')}
          value={pin}
          onChange={(event) => setPin(event.target.value)}
          inputMode="numeric"
          maxLength={4}
          autoComplete="off"
          autoFocus
        />
        <FormError message={error} />
        <Button type="submit" disabled={busy || !PIN.test(pin)}>
          {t('players.claimConfirm')}
        </Button>
      </form>
    </Card>
  );
}
