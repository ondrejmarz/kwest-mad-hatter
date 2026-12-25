import { useState } from 'react';

import { useTranslation } from '../../i18n/LocaleProvider';
import { useInstallPrompt } from '../../platform/install/useInstallPrompt';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';

import { InstallInstructionsDialog } from './InstallInstructionsDialog';

/**
 * Add-to-home-screen nudge on the entry screen, where a player first opens the shared link.
 * Hidden once the app runs installed. On Android/Chromium the button replays the captured
 * native install prompt (the real OS dialog); on iOS — which has no such event — it opens the
 * platform how-to. Dismissible for the session; it reappears on the next visit to the entry
 * screen, which is rare once a player has joined a group.
 */
export function InstallBanner() {
  const { t } = useTranslation();
  const { isStandalone, installed, canPrompt, promptInstall } = useInstallPrompt();
  const [dismissed, setDismissed] = useState(false);
  const [showHow, setShowHow] = useState(false);

  if (isStandalone || installed || dismissed) return null;

  const onInstall = (): void => {
    if (canPrompt) {
      void promptInstall();
    } else {
      setShowHow(true);
    }
  };

  return (
    // No horizontal padding of its own — it sits in the entry shell's padded scroll area, so it
    // matches the width of the cards below it; the bottom margin keeps them from touching. On a wide
    // screen it keeps the group list's width instead of stretching across.
    <div className="mx-auto mb-4 max-w-lg">
      {/* A card with a round close button top-right, and the action on its own full-width row
          below so it reaches the right wall, under the close button. */}
      <div className="rounded-card border border-border bg-surface-raised p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <img
            src="/pwa-192x192.png"
            alt=""
            aria-hidden="true"
            className="h-10 w-10 shrink-0 rounded-inner"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-content">{t('install.title')}</p>
            <p className="mt-0.5 text-sm text-content-muted">{t('install.subtitle')}</p>
          </div>
          <button
            type="button"
            aria-label={t('common.close')}
            onClick={() => setDismissed(true)}
            className="-mr-2 -mt-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-content-muted"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-3 flex justify-end">
          <Button onClick={onInstall}>
            {canPrompt ? t('install.installButton') : t('install.howToButton')}
          </Button>
        </div>
      </div>
      <InstallInstructionsDialog open={showHow} onClose={() => setShowHow(false)} />
    </div>
  );
}
