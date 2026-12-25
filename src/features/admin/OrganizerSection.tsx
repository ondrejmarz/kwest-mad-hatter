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

interface OrganizerScreen {
  readonly path: string;
  readonly icon: IconName;
  readonly label: TranslationKey;
}

/**
 * The organizer's screens on the profile, each a row, in three groups: the group's catalog and
 * setup, coins for several players, and the organizers themselves. A new one is one more entry.
 */
const GROUPS: readonly (readonly OrganizerScreen[])[] = [
  [
    { path: '/profile/import', icon: 'import', label: 'admin.import' },
    { path: '/profile/library-updates', icon: 'refresh', label: 'library.updatesTitle' },
    { path: '/profile/group-code', icon: 'reset', label: 'admin.resetCode' },
    { path: '/profile/settings', icon: 'settings', label: 'admin.settings' },
  ],
  [{ path: '/profile/coins', icon: 'coins', label: 'admin.bulkCoins' }],
  [
    { path: '/profile/organizers', icon: 'players', label: 'organizers.listTitle' },
    { path: '/profile/invite', icon: 'userPlus', label: 'organizers.invite' },
  ],
];

const CARD = 'divide-y divide-border rounded-card border border-border bg-surface-raised';

/**
 * "Organizátor" on an admin's profile (spec 9.4): what an organizer needs now and then, each on a
 * screen of its own, in three cards with no headings of their own. First the catalog import, the
 * library's updates with how many wait (spec 4), a new group code and the group settings; then coins
 * for several players; then the organizers, an invite for a new one (spec 2) and, in red like leaving
 * the group, resigning. The round's own actions sit on the board, a new poll among the polls. Lives
 * in the admin feature so it stays in the lazy admin chunk.
 */
export function OrganizerSection() {
  const { t } = useTranslation();
  const { uid, turnus } = useSession();
  const openScreen = useOpenScreen();
  const [leaving, setLeaving] = useState(false);
  // Restoring an edited copy is a choice, not news: only newer library versions count.
  const updates = useLibraryUpdates()?.filter((row) => !row.restore).length ?? 0;

  const leave = (): void => {
    if (turnus === null || uid === null || leaving) return;
    setLeaving(true);
    // On success the role listener flips this device to player and this section goes.
    void leaveAdmin(db, turnus.id, uid).finally(() => setLeaving(false));
  };

  const row = (screen: OrganizerScreen) => (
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
  );
  const last = GROUPS.length - 1;

  return (
    <Section title={t('profile.organizer')}>
      <div className="flex flex-col gap-3">
        {GROUPS.map((group, index) => (
          <div key={group[0]?.path} className={CARD}>
            {group.map(row)}
            {index === last && (
              <MenuRow
                icon="adminOff"
                label={t('admin.leaveAdmin')}
                danger
                disabled={leaving}
                onClick={leave}
              />
            )}
          </div>
        ))}
      </div>
    </Section>
  );
}
