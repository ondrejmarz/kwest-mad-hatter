import { useState } from 'react';

import { db } from '../../data/firebase';
import { leaveAdmin } from '../../data/transactions/leaveAdmin';
import { useTranslation } from '../../i18n/LocaleProvider';
import type { TranslationKey } from '../../i18n/translate';
import { Chip } from '../../ui/Chip';
import type { IconName } from '../../ui/Icon';
import { MenuRow } from '../../ui/MenuRow';
import { Section } from '../../ui/Section';
import { useOpenScreen, useSession } from '../session';

import { useLibraryUpdates } from './library/useLibraryUpdates';

/** The organizer's screens on the profile, each a row; a new one is one more entry. */
const SCREENS: readonly { path: string; icon: IconName; label: TranslationKey }[] = [
  { path: '/profile/import', icon: 'import', label: 'admin.import' },
  { path: '/profile/library-updates', icon: 'refresh', label: 'library.updatesTitle' },
  { path: '/profile/settings', icon: 'settings', label: 'admin.settings' },
  { path: '/profile/coins', icon: 'coins', label: 'admin.bulkCoins' },
  { path: '/profile/organizers', icon: 'players', label: 'organizers.title' },
  { path: '/profile/invite', icon: 'userPlus', label: 'organizers.invite' },
  { path: '/profile/group-code', icon: 'reset', label: 'admin.resetCode' },
];

/**
 * "Organizátor" on an admin's profile (spec 9.4): what an organizer needs now and then, the catalog
 * import, the library's updates with how many wait (spec 4), the group settings, coins for several
 * players, the organizers and an invite for a new one (spec 2), and a new group code, each on a
 * screen of its own, then the self-downgrade. The round's
 * own actions sit on the board, a new poll among the polls. Lives in the admin feature so it stays
 * in the lazy admin chunk.
 */
export function OrganizerSection() {
  const { t } = useTranslation();
  const { uid, turnus } = useSession();
  const openScreen = useOpenScreen();
  const [leaving, setLeaving] = useState(false);
  const updates = useLibraryUpdates()?.length ?? 0;

  const leave = (): void => {
    if (turnus === null || uid === null || leaving) return;
    setLeaving(true);
    // On success the role listener flips this device to player and this section goes.
    void leaveAdmin(db, turnus.id, uid).finally(() => setLeaving(false));
  };

  return (
    <Section title={t('profile.organizer')}>
      <div className="divide-y divide-border rounded-card border border-border bg-surface-raised">
        {SCREENS.map((screen) => (
          <MenuRow
            key={screen.path}
            icon={screen.icon}
            label={t(screen.label)}
            {...(screen.path === '/profile/library-updates' && updates > 0
              ? { trailing: <Chip tone="accent">{updates}</Chip> }
              : {})}
            chevron
            onClick={() => openScreen(screen.path)}
          />
        ))}
        <MenuRow icon="adminOff" label={t('admin.leaveAdmin')} disabled={leaving} onClick={leave} />
      </div>
    </Section>
  );
}
