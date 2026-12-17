import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useTranslation } from '../../i18n/LocaleProvider';
import { useInstallPrompt } from '../../platform/install/useInstallPrompt';
import { LanguageSwitcher } from '../../ui/LanguageSwitcher';
import { MenuRow } from '../../ui/MenuRow';
import { InstallInstructionsDialog } from '../install';
import { useIsOwner } from '../session';

/**
 * The rows the entry screen and the profile share in their app menu: the language, the rules,
 * until the app runs installed, installing it (the browser's own install dialog where it offers one,
 * the how-to elsewhere) and, for the app owner, "Správa aplikace" (spec 2). Each caller puts them in
 * its card and adds its own last row.
 */
export function AppMenuRows({ rulesPath }: { rulesPath: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const install = useInstallPrompt();
  const [helpOpen, setHelpOpen] = useState(false);
  const isOwner = useIsOwner();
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
      {isOwner === true && (
        <MenuRow
          icon="shield"
          label={t('owner.title')}
          chevron
          onClick={() => void navigate('/owner', { state: { from: pathname } })}
        />
      )}
      <InstallInstructionsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
}
