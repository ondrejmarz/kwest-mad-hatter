import { useState } from 'react';

import { useTranslation } from '../../i18n/LocaleProvider';
import { copyText } from '../../platform/share/share';
import { Button } from '../../ui/Button';

/**
 * Signed in with Google but not the app owner (yet): the account's uid to copy, and nothing about
 * how an owner is made (an `owners` doc by hand in the Firebase console, see the README). The page
 * switches over by itself once that doc exists.
 */
export function NotOwnerCard({ uid, email }: { uid: string; email: string | null }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-4">
      <p className="font-semibold text-content">{t('owner.notOwnerTitle')}</p>
      {email !== null && (
        <p className="text-sm text-content-muted">{t('owner.account', { email })}</p>
      )}
      <p className="break-all rounded-inner bg-surface px-3 py-2 font-mono text-sm text-content">
        {uid}
      </p>
      <Button variant="secondary" onClick={() => void copyText(uid).then(setCopied)}>
        {copied ? t('organizers.copied') : t('owner.copyUid')}
      </Button>
    </div>
  );
}
