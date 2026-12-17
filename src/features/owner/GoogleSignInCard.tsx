import { useState } from 'react';

import { type GoogleSignInFailure, signInWithGoogle } from '../../data/ownerAuth';
import { useTranslation } from '../../i18n/LocaleProvider';
import type { TranslationKey } from '../../i18n/translate';
import { Button } from '../../ui/Button';
import { FormError } from '../../ui/FormError';

const FAILURE_KEYS: Record<GoogleSignInFailure, TranslationKey> = {
  cancelled: 'owner.signInCancelled',
  blocked: 'owner.signInBlocked',
  offline: 'entry.offline',
  failed: 'owner.signInFailed',
};

/**
 * "Přihlásit se přes Google" (spec 2): links a Google account to this device's anonymous account,
 * keeping its uid. When the account already belongs to another device, this device signs in as
 * that one and is told so (`onSwitched`).
 */
export function GoogleSignInCard({
  onLinked,
  onSwitched,
}: {
  onLinked: () => void;
  onSwitched: () => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await signInWithGoogle();
    setBusy(false);
    if (!result.ok) setError(t(FAILURE_KEYS[result.error]));
    else if (result.value === 'switched') onSwitched();
    else onLinked();
  };

  return (
    <div className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-4">
      <p className="text-sm text-content-muted">{t('owner.signInHint')}</p>
      <FormError message={error} />
      <Button onClick={() => void signIn()} disabled={busy}>
        {t('owner.signIn')}
      </Button>
    </div>
  );
}
