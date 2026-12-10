import { useState } from 'react';

import type { OrganizerRow } from '../../domain/organizers';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { Dialog } from '../../ui/Dialog';
import { Spinner } from '../../ui/Spinner';

import { formatMoment } from './formatMoment';
import { InviteList } from './InviteList';
import { RemoveOrganizerDialog } from './RemoveOrganizerDialog';
import { useOrganizers } from './useOrganizers';

/** "Organizátoři" in a dialog, as the app owner opens it from a group's detail. */
export function OrganizersDialog({
  turnusId,
  memberEpoch,
  onClose,
}: {
  turnusId: string;
  memberEpoch: number;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog open onClose={onClose} title={t('organizers.title')}>
      <OrganizersPanel turnusId={turnusId} memberEpoch={memberEpoch} />
    </Dialog>
  );
}

/**
 * "Organizátoři" (spec 2), on an organizer's screen from the profile and in the app owner's dialog
 * from a group's detail: every organizer of the group with their character (or none) and since
 * when, each but oneself with "Odebrat" (oneself steps down on the profile instead), then the
 * unused invites to cancel.
 */
export function OrganizersPanel({
  turnusId,
  memberEpoch,
}: {
  turnusId: string;
  memberEpoch: number;
}) {
  const { t, locale } = useTranslation();
  // The list is opened for a moment; an invite that runs out meanwhile shows as live until reopened.
  const [now] = useState(() => Date.now());
  const { rows, invites, failed } = useOrganizers(turnusId, memberEpoch, now);
  const [removing, setRemoving] = useState<OrganizerRow | null>(null);

  return (
    <>
      <div className="flex flex-col gap-4">
        {rows === null ? (
          failed ? (
            <p className="text-sm text-danger">{t('organizers.failed')}</p>
          ) : (
            <div className="flex justify-center py-4">
              <Spinner />
            </div>
          )
        ) : rows.length === 0 ? (
          <p className="text-sm text-content-muted">{t('organizers.empty')}</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
            {rows.map((row) => (
              <li key={row.uid} className="flex min-h-[56px] items-center gap-3 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-medium text-content">
                    <span className="truncate">
                      {row.characterName ?? t('organizers.noCharacter')}
                    </span>
                    {row.isMe && <Chip tone="accent">{t('organizers.you')}</Chip>}
                  </p>
                  {row.joinedAt !== null && (
                    <p className="text-xs text-content-muted">
                      {t('organizers.since', { date: formatMoment(row.joinedAt, locale) })}
                    </p>
                  )}
                </div>
                {!row.isMe && (
                  <Button variant="secondary" onClick={() => setRemoving(row)}>
                    {t('organizers.remove')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        <InviteList turnusId={turnusId} invites={invites} now={now} />
      </div>

      {removing !== null && (
        <RemoveOrganizerDialog
          turnusId={turnusId}
          organizer={removing}
          onClose={() => setRemoving(null)}
        />
      )}
    </>
  );
}
