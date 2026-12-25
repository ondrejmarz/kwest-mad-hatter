import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useTranslation } from '../../i18n/LocaleProvider';
import { useInstallPrompt } from '../../platform/install/useInstallPrompt';
import { LanguageSwitcher } from '../../ui/LanguageSwitcher';
import { MenuRow } from '../../ui/MenuRow';
import { InstallInstructionsDialog } from '../install';

/**
 * The "Aplikace" menu, the same on the entry screen and the profile: the language, the rules, until
 * the app runs installed, installing it (the browser's own install dialog where it offers one, the
 * how-to elsewhere) and "O aplikaci". The rules and the about page open inside the shell they are
 * reached from, so each caller names their paths. The entry screen adds "Správa aplikace" for the
 * app owner after them (spec 2).
 */
export function AppMenuRows({ rulesPath, aboutPath }: { rulesPath: string; aboutPath: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const install = useInstallPrompt();
  const [helpOpen, setHelpOpen] = useState(false);
  const canInstall = !install.isStandalone && !install.installed;

  return (
    <>
      <MenuRow icon="language" label={t('common.language')} trailing={<LanguageSwitcher />} />
      <MenuRow
        icon="rules"
        label={t('profile.rules')}
        chevron
        onClick={() => void navigate(rulesPath, { state: { from: pathname } })}
      />
      {canInstall && (
        <MenuRow
          icon="install"
          label={t('profile.install')}
          chevron
          onClick={() => {
            if (install.canPrompt) void install.promptInstall();
            else setHelpOpen(true);
          }}
        />
      )}
      <MenuRow
        icon="about"
        label={t('about.title')}
        chevron
        onClick={() => void navigate(aboutPath, { state: { from: pathname } })}
      />
      <InstallInstructionsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
}
