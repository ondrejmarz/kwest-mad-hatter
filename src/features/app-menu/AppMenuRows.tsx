import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useTranslation } from '../../i18n/LocaleProvider';
import { useInstallPrompt } from '../../platform/install/useInstallPrompt';
import { LanguageSwitcher } from '../../ui/LanguageSwitcher';
import { MenuRow } from '../../ui/MenuRow';
import { InstallInstructionsDialog } from '../install';

/**
 * The rows the entry screen and the profile share in their app menu: the language, the rules and,
 * until the app runs installed, installing it (the browser's own install dialog where it offers one,
 * the how-to elsewhere). Each caller puts them in its card and adds its own last row.
 */
export function AppMenuRows({ rulesPath }: { rulesPath: string }) {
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
      <InstallInstructionsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
}
