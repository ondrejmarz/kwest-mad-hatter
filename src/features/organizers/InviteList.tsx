import { useState } from 'react';

import { db } from '../../data/firebase';
import { cancelOrganizerInvite } from '../../data/organizerAdmin';
import { isInviteLive, type OrganizerInvite } from '../../domain/organizers';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { FormError } from '../../ui/FormError';
import { SectionLabel } from '../../ui/SectionLabel';

import { formatMoment } from './formatMoment';

/** The group's unused organizer invites, live ones first, each with "Zrušit" (spec 2). */
export function InviteList({
  turnusId,
  invites,
  now,
}: {
  turnusId: string;
  invites: readonly OrganizerInvite[];
  now: number;
}) {
  const { t, locale } = useTranslation();
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (invites.length === 0) return null;

  const cancel = async (code: string): Promise<void> => {
    setCancelling(code);
    setError(null);
    const result = await cancelOrganizerInvite(db, turnusId, code);
    setCancelling(null);
    if (!result.ok) setError(t('organizers.failed'));
  };

  return (
    <div className="flex flex-col gap-2">
      <SectionLabel as="h3">{t('organizers.invites')}</SectionLabel>
      <ul className="divide-y divide-border rounded-inner border border-border bg-surface">
        {invites.map((invite) => (
          <li key={invite.code} className="flex min-h-[56px] items-center gap-3 px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-sm font-semibold tracking-widest text-content">
                {invite.code}
              </p>
              <p className="text-xs text-content-muted">
                {isInviteLive(invite, now)
                  ? t('organizers.validUntil', { date: formatMoment(invite.expiresAt, locale) })
                  : t('organizers.expired')}
              </p>
            </div>
            <Button
              variant="secondary"
              disabled={cancelling !== null}
              onClick={() => void cancel(invite.code)}
            >
              {t('organizers.cancelInvite')}
            </Button>
          </li>
        ))}
      </ul>
      <FormError message={error} />
    </div>
  );
}
