import { type FormEvent, useState } from 'react';

import { db } from '../../data/firebase';
import { changeOwnPin } from '../../data/transactions/changeOwnPin';
import { setPlayerPin } from '../../data/transactions/setPlayerPin';
import type { Player } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { FormError } from '../../ui/FormError';
import { TextInput } from '../../ui/TextInput';
import { useSession } from '../session';

const PIN = /^\d{4}$/;

/**
 * The owner changes their character's PIN (spec 3b): the current one, checked by the rules, then
 * the new one twice. A forgotten PIN is the organizer's to replace. An organizer may set any PIN
 * anyway, so on their device the current one isn't asked for (the rules would let it pass unchecked).
 */
export function ChangePinDialog({ player, onClose }: { player: Player; onClose: () => void }) {
  const { t } = useTranslation();
  const { uid, turnus, role } = useSession();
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

  return (
    <Dialog open onClose={onClose} title={t('profile.changePin')}>
      {done ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-content-muted">{t('profile.pinChanged')}</p>
          <Button onClick={onClose}>{t('common.done')}</Button>
        </div>
      ) : (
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
      )}
    </Dialog>
  );
}
