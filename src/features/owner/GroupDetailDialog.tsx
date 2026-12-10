import { useState } from 'react';

import { db } from '../../data/firebase';
import { disableAdminCode, setGroupArchived } from '../../data/organizerAdmin';
import type { Turnus } from '../../data/schemas/turnus';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { Dialog } from '../../ui/Dialog';
import { FormError } from '../../ui/FormError';
import { MenuRow } from '../../ui/MenuRow';
import { InviteDialog, OrganizersDialog } from '../organizers';

type Open = 'organizers' | 'invite' | 'adminCode' | null;

/**
 * One group on the app owner's page (spec 2): its organizers, a new organizer invite, opening it to
 * players or archiving it, and switching its shared admin code off. Nothing of the game inside: the
 * owner plays only by joining like anyone else.
 */
export function GroupDetailDialog({
  group,
  organizerCount,
  onClose,
}: {
  group: Turnus;
  organizerCount: number | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<Open>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adminCodeOff, setAdminCodeOff] = useState(false);
  const close = (): void => setOpen(null);

  const run = async (action: () => Promise<{ ok: boolean }>): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    setError(null);
    const result = await action();
    setBusy(false);
    if (!result.ok) setError(t('owner.failed'));
    return result.ok;
  };

  const toggleArchived = (): void =>
    void run(() => setGroupArchived(db, group.id, !group.archived));

  const switchAdminCodeOff = async (): Promise<void> => {
    if (await run(() => disableAdminCode(db, group.id))) {
      setAdminCodeOff(true);
      close();
    }
  };

  return (
    <Dialog open onClose={onClose} title={group.name}>
      <div className="flex flex-col gap-3">
        <p className="flex flex-wrap items-center gap-2 text-sm text-content-muted">
          <Chip tone={group.archived ? 'muted' : 'success'}>
            {t(group.archived ? 'owner.archived' : 'owner.open')}
          </Chip>
          <span className="font-mono">{group.slug}</span>
        </p>
        <p className="text-sm text-content-muted">
          {t(group.archived ? 'owner.archivedHint' : 'owner.openHint')}
        </p>
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          <MenuRow
            icon="players"
            label={
              organizerCount === null
                ? t('organizers.title')
                : t('owner.organizerCount', { count: organizerCount })
            }
            chevron
            onClick={() => setOpen('organizers')}
          />
          <MenuRow
            icon="userPlus"
            label={t('owner.newInvite')}
            chevron
            onClick={() => setOpen('invite')}
          />
          <MenuRow
            icon="archive"
            label={t(group.archived ? 'owner.openGroup' : 'owner.archive')}
            disabled={busy}
            onClick={toggleArchived}
          />
          <MenuRow
            icon="key"
            label={t(adminCodeOff ? 'owner.adminCodeOff' : 'owner.disableAdminCode')}
            disabled={adminCodeOff}
            chevron={!adminCodeOff}
            onClick={() => setOpen('adminCode')}
          />
        </div>
        <FormError message={error} />
      </div>

      {open === 'organizers' && (
        <OrganizersDialog turnusId={group.id} memberEpoch={group.memberEpoch} onClose={close} />
      )}
      {open === 'invite' && (
        <InviteDialog
          turnusId={group.id}
          slug={group.slug}
          groupName={group.name}
          onClose={close}
        />
      )}
      <Dialog open={open === 'adminCode'} onClose={close} title={t('owner.disableAdminCode')}>
        <div className="flex flex-col gap-3">
          <p className="text-sm text-content-muted">{t('owner.disableAdminCodeBody')}</p>
          <FormError message={error} />
          <Button variant="danger" disabled={busy} onClick={() => void switchAdminCodeOff()}>
            {t('owner.disableAdminCodeSubmit')}
          </Button>
        </div>
      </Dialog>
    </Dialog>
  );
}
