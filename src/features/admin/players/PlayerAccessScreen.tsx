import { useState } from 'react';
import { Navigate } from 'react-router-dom';

import { db } from '../../../data/firebase';
import { releasePlayerDevices } from '../../../data/transactions/releasePlayerDevices';
import { setPlayerPin } from '../../../data/transactions/setPlayerPin';
import type { Player } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { TextInput } from '../../../ui/TextInput';
import { useRoutePlayer, useSession } from '../../session';

const BACK = '/players';
const PIN = /^\d{4}$/;

/**
 * "Přístup k postavě" (spec 9.4), the organizer's half of a character's access: how many devices it
 * is on, a new PIN for a player who forgot theirs (the old one is never shown), and releasing it
 * from every device, asked twice, for a PIN that got around. Releasing alone keeps the PIN, so a
 * leaked one wants a new PIN as well. Only an approved character has any access to manage.
 */
export function PlayerAccessScreen() {
  const { t } = useTranslation();
  const { role } = useSession();
  const { loading, player } = useRoutePlayer();
  if (role !== 'admin' || (!loading && (player === null || player.status !== 'approved'))) {
    return <Navigate to={BACK} replace />;
  }
  return (
    <SubScreen
      title={`${t('playerActions.access')}: ${player?.name ?? ''}`}
      backTo={BACK}
      loading={player === null}
    >
      {player !== null && <AccessForm player={player} />}
    </SubScreen>
  );
}

function AccessForm({ player }: { player: Player }) {
  const { t } = useTranslation();
  const { turnus } = useSession();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const devices = player.ownerUids.length;

  const savePin = async (): Promise<void> => {
    if (busy || turnus === null || !PIN.test(pin)) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const result = await setPlayerPin(db, turnus.id, player.id, pin);
    setBusy(false);
    if (!result.ok) {
      setError(t('entry.offline'));
      return;
    }
    setPin('');
    setNotice(t('players.pinSet', { name: player.name }));
  };

  const release = async (): Promise<void> => {
    if (busy || turnus === null) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const result = await releasePlayerDevices(db, turnus.id, player.id, player.ownerUids);
    setBusy(false);
    setConfirming(false);
    if (result.ok) setNotice(t('players.devicesReleased', { name: player.name }));
    else setError(t('entry.offline'));
  };

  return (
    <Card className="flex flex-col gap-3">
      <p className="text-sm text-content-muted">{t('players.accessDevices', { count: devices })}</p>
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <TextInput
            label={t('players.newPinLabel')}
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
          />
        </div>
        <Button
          variant="secondary"
          disabled={busy || !PIN.test(pin)}
          onClick={() => void savePin()}
        >
          {t('players.setPin')}
        </Button>
      </div>
      {confirming ? (
        <div className="flex flex-col gap-2 rounded-inner border border-danger/40 bg-surface p-3">
          <p className="text-sm text-content">
            {t('players.releaseConfirmBody', { name: player.name })}
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setConfirming(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              disabled={busy}
              onClick={() => void release()}
            >
              {t('players.releaseConfirm')}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="secondary"
          disabled={busy || devices === 0}
          onClick={() => setConfirming(true)}
        >
          {t('players.releaseDevices')}
        </Button>
      )}
      <FormError message={error} />
      {notice !== null && <p className="text-sm text-success">{notice}</p>}
    </Card>
  );
}
