import { useState } from 'react';

import { db } from '../../../data/firebase';
import { releasePlayerDevices } from '../../../data/transactions/releasePlayerDevices';
import { setPlayerPin } from '../../../data/transactions/setPlayerPin';
import type { Player } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { FormError } from '../../../ui/FormError';
import { TextInput } from '../../../ui/TextInput';

const PIN = /^\d{4}$/;

/**
 * The organizer's half of a character's access (spec 9.4), at the end of the edit dialog: how many
 * devices it is on, a new PIN for a player who forgot theirs (the old one is never shown), and
 * releasing it from every device, asked twice, for a PIN that got around. Releasing alone keeps
 * the PIN, so a leaked one wants a new PIN as well.
 */
export function PlayerAccessSection({ player, turnusId }: { player: Player; turnusId: string }) {
  const { t } = useTranslation();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const devices = player.ownerUids.length;

  const savePin = async (): Promise<void> => {
    if (busy || !PIN.test(pin)) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const result = await setPlayerPin(db, turnusId, player.id, pin);
    setBusy(false);
    if (!result.ok) {
      setError(t('entry.offline'));
      return;
    }
    setPin('');
    setNotice(t('players.pinSet', { name: player.name }));
  };

  const release = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const result = await releasePlayerDevices(db, turnusId, player.id, player.ownerUids);
    setBusy(false);
    setConfirming(false);
    if (result.ok) setNotice(t('players.devicesReleased', { name: player.name }));
    else setError(t('entry.offline'));
  };

  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
      <div>
        <p className="text-sm font-medium text-content">{t('players.accessTitle')}</p>
        <p className="text-sm text-content-muted">
          {t('players.accessDevices', { count: devices })}
        </p>
      </div>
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
        <div className="flex flex-col gap-2 rounded-xl border border-danger/40 bg-surface p-3">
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
    </div>
  );
}
