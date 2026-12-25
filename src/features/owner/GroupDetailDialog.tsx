import { useState } from 'react';

import { db } from '../../data/firebase';
import { setGroupArchived } from '../../data/organizerAdmin';
import type { Turnus } from '../../data/schemas/turnus';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Chip } from '../../ui/Chip';
import { Dialog } from '../../ui/Dialog';
import { FormError } from '../../ui/FormError';
import { MenuRow } from '../../ui/MenuRow';
import { useOpenScreen } from '../session';

/**
 * One group on the app owner's page (spec 2): its organizers, a new organizer invite and switching
 * its shared organizer code off, each a page of its own, then, set apart, opening it to players or
 * archiving it, which happens at once. Nothing of the game inside: the owner plays only by joining
 * like anyone else.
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
  const openScreen = useOpenScreen();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const open = (page: string): void => openScreen(`/owner/groups/${group.id}/${page}`);

  const toggleArchived = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    const result = await setGroupArchived(db, group.id, !group.archived);
    setBusy(false);
    if (!result.ok) setFailed(true);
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
        <div className="divide-y divide-border rounded-inner border border-border bg-surface">
          <MenuRow
            icon="players"
            label={
              organizerCount === null
                ? t('organizers.title')
                : t('owner.organizerCount', { count: organizerCount })
            }
            chevron
            onClick={() => open('organizers')}
          />
          <MenuRow
            icon="userPlus"
            label={t('owner.newInvite')}
            chevron
            onClick={() => open('invite')}
          />
          <MenuRow
            icon="key"
            label={t('owner.disableAdminCode')}
            chevron
            onClick={() => open('admin-code')}
          />
        </div>
        <div className="mt-2 rounded-inner border border-border bg-surface">
          <MenuRow
            icon="archive"
            label={t(group.archived ? 'owner.openGroup' : 'owner.archive')}
            disabled={busy}
            onClick={() => void toggleArchived()}
          />
        </div>
        <FormError message={failed ? t('owner.failed') : null} />
      </div>
    </Dialog>
  );
}
