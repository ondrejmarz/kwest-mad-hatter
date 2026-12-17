import { useState } from 'react';

import { db } from '../../data/firebase';
import { removeOrganizer } from '../../data/transactions/removeOrganizer';
import type { OrganizerRow } from '../../domain/organizers';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { FormError } from '../../ui/FormError';

/** Confirms demoting an organizer to player (spec 2); their device and character stay as they are. */
export function RemoveOrganizerDialog({
  turnusId,
  organizer,
  onClose,
}: {
  turnusId: string;
  organizer: OrganizerRow;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const body =
    organizer.characterName === null
      ? t('organizers.removeBodyNoCharacter')
      : t('organizers.removeBody', { name: organizer.characterName });

  const remove = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await removeOrganizer(db, turnusId, organizer.uid);
    setBusy(false);
    if (result.ok) onClose();
    else setError(t('organizers.failed'));
  };

  return (
    <Dialog open onClose={onClose} title={t('organizers.removeTitle')}>
      <div className="flex flex-col gap-3">
        <p className="text-sm text-content-muted">{body}</p>
        <FormError message={error} />
        <Button variant="danger" onClick={() => void remove()} disabled={busy}>
          {t('organizers.removeSubmit')}
        </Button>
      </div>
    </Dialog>
  );
}
