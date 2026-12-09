import { useState } from 'react';

import { db } from '../../data/firebase';
import { unclaimPlayer } from '../../data/transactions/unclaimPlayer';
import type { Player } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { FormError } from '../../ui/FormError';
import { MenuRow } from '../../ui/MenuRow';
import { Section } from '../../ui/Section';
import { useSession } from '../session';

import { ChangePinDialog } from './ChangePinDialog';

/**
 * "Postava" on the profile (spec 3b): how many devices the character is on (one more than the
 * player knows of is a reason to call the organizer), changing its PIN, and releasing it from
 * this device. Only for a device that has a character.
 */
export function CharacterSection({ player }: { player: Player }) {
  const { t } = useTranslation();
  const { uid, turnus } = useSession();
  const [open, setOpen] = useState<'pin' | 'unlink' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unlink = async (): Promise<void> => {
    if (uid === null || turnus === null || busy) return;
    setBusy(true);
    setError(null);
    const result = await unclaimPlayer(db, turnus.id, player.id, uid);
    setBusy(false);
    // On success this device has no character any more, and the section goes with it.
    if (!result.ok) setError(t('entry.offline'));
  };

  return (
    <Section title={t('profile.characterSection')}>
      <div className="divide-y divide-border rounded-card border border-border bg-surface-raised">
        <MenuRow
          icon="devices"
          label={t('profile.devices')}
          trailing={
            <span className="text-sm tabular-nums text-content-muted">
              {player.ownerUids.length}
            </span>
          }
        />
        <MenuRow icon="key" label={t('profile.changePin')} chevron onClick={() => setOpen('pin')} />
        <MenuRow
          icon="unlink"
          label={t('profile.unlink')}
          danger
          onClick={() => setOpen('unlink')}
        />
      </div>

      {open === 'pin' && <ChangePinDialog player={player} onClose={() => setOpen(null)} />}
      {open === 'unlink' && (
        <Dialog open onClose={() => setOpen(null)} title={t('profile.unlink')}>
          <div className="flex flex-col gap-3">
            <p className="text-sm text-content-muted">
              {t('profile.unlinkBody', { name: player.name })}
            </p>
            <FormError message={error} />
            <Button variant="danger" disabled={busy} onClick={() => void unlink()}>
              {t('profile.unlinkConfirm')}
            </Button>
          </div>
        </Dialog>
      )}
    </Section>
  );
}
