import { useState } from 'react';

import { db } from '../../data/firebase';
import { createOrganizerInvite } from '../../data/organizerAdmin';
import type { OrganizerInvite } from '../../domain/organizers';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { FormError } from '../../ui/FormError';
import { useSession } from '../session';

import { InviteCodeCard } from './InviteCodeCard';

/** "Pozvat organizátora" in a dialog, as the app owner opens it from a group's detail. */
export function InviteDialog({
  turnusId,
  slug,
  groupName,
  onClose,
}: {
  turnusId: string;
  slug: string;
  groupName: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog open onClose={onClose} title={t('organizers.invite')}>
      <InvitePanel turnusId={turnusId} slug={slug} groupName={groupName} onDone={onClose} />
    </Dialog>
  );
}

/**
 * "Pozvat organizátora" (spec 2): says what an invite does, makes one on request, then shows it to
 * pass on. On an organizer's screen from the profile and in the app owner's dialog from a group's
 * detail.
 */
export function InvitePanel({
  turnusId,
  slug,
  groupName,
  onDone,
}: {
  turnusId: string;
  slug: string;
  groupName: string;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const { uid } = useSession();
  const [invite, setInvite] = useState<OrganizerInvite | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async (): Promise<void> => {
    if (uid === null || busy) return;
    setBusy(true);
    setError(null);
    const result = await createOrganizerInvite(db, turnusId, uid);
    setBusy(false);
    if (result.ok) setInvite(result.value);
    else setError(t('organizers.failed'));
  };

  return invite !== null ? (
    <div className="flex flex-col gap-3">
      <InviteCodeCard invite={invite} slug={slug} groupName={groupName} />
      <Button onClick={onDone}>{t('common.done')}</Button>
    </div>
  ) : (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-content-muted">{t('organizers.inviteHint')}</p>
      <FormError message={error} />
      <Button onClick={() => void create()} disabled={busy}>
        {t('organizers.inviteCreate')}
      </Button>
    </div>
  );
}
