import { useState } from 'react';

import { db } from '../../data/firebase';
import { leaveAdmin } from '../../data/transactions/leaveAdmin';
import { useTranslation } from '../../i18n/LocaleProvider';
import { MenuRow } from '../../ui/MenuRow';
import { Section } from '../../ui/Section';
import { InviteDialog, OrganizersDialog } from '../organizers';
import { useSession, useTurnus } from '../session';

import { ImportDialog } from './catalog/ImportDialog';
import { ResetGroupCodeDialog } from './settings/ResetGroupCodeDialog';
import { SettingsDialog } from './settings/SettingsDialog';

type Which = 'import' | 'settings' | 'code' | 'organizers' | 'invite' | null;

/**
 * "Organizátor" at the end of an admin's profile (spec 9.4): what an organizer needs now and then,
 * the catalog import, the group settings, the organizers and an invite for a new one (spec 2), and
 * a new group code, each opening its dialog, and the self-downgrade. The round's own actions sit on the board, a new poll among the polls. Lives in
 * the admin feature so it stays in the lazy admin chunk.
 */
export function OrganizerSection() {
  const { t } = useTranslation();
  const { uid, turnus } = useSession();
  const live = useTurnus();
  const group = live.status === 'ready' ? live.data : null;
  const [open, setOpen] = useState<Which>(null);
  const [leaving, setLeaving] = useState(false);
  const close = (): void => setOpen(null);

  const leave = (): void => {
    if (turnus === null || uid === null || leaving) return;
    setLeaving(true);
    // On success the role listener flips this device to player and this section goes.
    void leaveAdmin(db, turnus.id, uid).finally(() => setLeaving(false));
  };

  return (
    <Section title={t('profile.organizer')}>
      <div className="divide-y divide-border rounded-card border border-border bg-surface-raised">
        <MenuRow
          icon="import"
          label={t('admin.import')}
          chevron
          onClick={() => setOpen('import')}
        />
        <MenuRow
          icon="settings"
          label={t('admin.settings')}
          chevron
          onClick={() => setOpen('settings')}
        />
        <MenuRow
          icon="players"
          label={t('organizers.title')}
          chevron
          disabled={group === null}
          onClick={() => setOpen('organizers')}
        />
        <MenuRow
          icon="userPlus"
          label={t('organizers.invite')}
          chevron
          disabled={group === null}
          onClick={() => setOpen('invite')}
        />
        <MenuRow
          icon="reset"
          label={t('admin.resetCode')}
          chevron
          onClick={() => setOpen('code')}
        />
        <MenuRow icon="adminOff" label={t('admin.leaveAdmin')} disabled={leaving} onClick={leave} />
      </div>

      {open === 'import' && <ImportDialog onClose={close} />}
      {open === 'settings' && <SettingsDialog onClose={close} />}
      {open === 'code' && <ResetGroupCodeDialog onClose={close} />}
      {open === 'organizers' && group !== null && (
        <OrganizersDialog turnusId={group.id} memberEpoch={group.memberEpoch} onClose={close} />
      )}
      {open === 'invite' && group !== null && (
        <InviteDialog
          turnusId={group.id}
          slug={group.slug}
          groupName={group.name}
          onClose={close}
        />
      )}
    </Section>
  );
}
