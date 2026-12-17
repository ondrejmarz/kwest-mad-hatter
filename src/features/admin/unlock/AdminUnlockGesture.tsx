import { type FormEvent, type ReactNode, useState } from 'react';

import { db } from '../../../data/firebase';
import { joinTurnus } from '../../../data/transactions/joinTurnus';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Dialog } from '../../../ui/Dialog';
import { FormError } from '../../../ui/FormError';
import { LongPress } from '../../../ui/LongPress';
import { TextInput } from '../../../ui/TextInput';
import { useSession } from '../../session';

/**
 * The hidden admin unlock: a long press on a screen's heading opens a sheet for the group's admin
 * code or a one-time organizer invite (spec 2). Either upgrades this device to organizer
 * (joinTurnus re-runs with it, and an invite is used up in the same commit); the role listener
 * then reveals the organizer's actions.
 */
export function AdminUnlockGesture({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { uid, turnus } = useSession();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (uid === null || turnus === null || busy) return;
    setBusy(true);
    setError(null);
    const result = await joinTurnus(db, turnus.id, uid, code.trim());
    setBusy(false);
    if (result.ok) {
      setOpen(false);
      setCode('');
    } else {
      setError(t('admin.unlockWrong'));
    }
  };

  return (
    <>
      <LongPress onLongPress={() => setOpen(true)}>{children}</LongPress>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('admin.unlockTitle')}>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <p className="text-sm text-content-muted">{t('admin.unlockHint')}</p>
          <TextInput
            value={code}
            onChange={(event) => setCode(event.target.value)}
            autoCapitalize="characters"
            autoComplete="off"
            autoFocus
          />
          <FormError message={error} />
          <Button type="submit" disabled={busy || code.trim().length === 0}>
            {t('admin.unlockSubmit')}
          </Button>
        </form>
      </Dialog>
    </>
  );
}
