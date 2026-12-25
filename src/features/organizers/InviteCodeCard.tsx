import { useState } from 'react';

import type { OrganizerInvite } from '../../domain/organizers';
import { useTranslation } from '../../i18n/LocaleProvider';
import { canShare, copyText, shareLink } from '../../platform/share/share';
import { Button } from '../../ui/Button';
import { inviteLink } from '../turnus-entry';

import { formatMoment } from './formatMoment';

/**
 * A fresh organizer invite as it is passed on (spec 2): the code in big letters, until when it
 * works, how to use it, and buttons to copy the code and to share (or, without a share sheet, copy)
 * the link that opens the group with the code filled in.
 */
export function InviteCodeCard({
  invite,
  slug,
  groupName,
}: {
  invite: OrganizerInvite;
  slug: string;
  groupName: string;
}) {
  const { t, locale } = useTranslation();
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const [failed, setFailed] = useState(false);
  const link = inviteLink(window.location.origin, slug, invite.code);

  const copy = async (what: 'code' | 'link'): Promise<void> => {
    const done = await copyText(what === 'code' ? invite.code : link);
    setCopied(done ? what : null);
    setFailed(!done);
  };

  const share = async (): Promise<void> => {
    if (!canShare()) {
      await copy('link');
      return;
    }
    const outcome = await shareLink({
      title: t('organizers.shareTitle', { group: groupName }),
      text: t('organizers.shareText', { group: groupName }),
      url: link,
    });
    setFailed(outcome === 'failed');
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="rounded-inner bg-surface px-4 py-3 text-center font-mono text-3xl font-semibold tracking-widest text-content">
        {invite.code}
      </p>
      <p className="text-center text-sm text-content-muted">
        {t('organizers.validUntil', { date: formatMoment(invite.expiresAt, locale) })}
      </p>
      <p className="text-sm text-content-muted">{t('organizers.inviteUse')}</p>
      <p className="break-all rounded-inner border border-border px-3 py-2 text-xs text-content-muted">
        {link}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={() => void copy('code')}>
          {copied === 'code' ? t('organizers.copied') : t('organizers.copyCode')}
        </Button>
        <Button variant="secondary" className="flex-1" onClick={() => void share()}>
          {copied === 'link'
            ? t('organizers.copied')
            : canShare()
              ? t('organizers.shareLink')
              : t('organizers.copyLink')}
        </Button>
      </div>
      {failed && <p className="text-sm text-danger">{t('organizers.copyFailed')}</p>}
    </div>
  );
}
