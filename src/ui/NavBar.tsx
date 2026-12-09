import { useTranslation } from '../i18n/LocaleProvider';
import type { TranslationKey } from '../i18n/translate';

import type { IconName } from './Icon';
import { TabBar } from './TabBar';

interface NavItem {
  to: string;
  labelKey: TranslationKey;
  icon: IconName;
}

/**
 * The in-app tabs, in order: the board, the tasks, the rewards, the players and the profile.
 * Exported so the shell can map a swipe to the visually adjacent tab and title the screen without
 * repeating the order.
 */
export function navItems(): readonly NavItem[] {
  return [
    { to: '/board', labelKey: 'nav.board', icon: 'board' },
    { to: '/tasks', labelKey: 'nav.tasks', icon: 'tasks' },
    { to: '/rewards', labelKey: 'nav.rewards', icon: 'rewards' },
    { to: '/players', labelKey: 'nav.players', icon: 'players' },
    { to: '/profile', labelKey: 'nav.profile', icon: 'profile' },
  ];
}

/** The in-app tab bar. The board's icon carries the number of things waiting on the player. */
export function NavBar({
  boardBadge,
  onSelect,
}: {
  boardBadge: number;
  onSelect: (to: string) => void;
}) {
  const { t } = useTranslation();
  const items = navItems().map((item) => ({
    to: item.to,
    label: t(item.labelKey),
    icon: item.icon,
    ...(item.to === '/board' ? { badge: boardBadge } : {}),
  }));
  return <TabBar items={items} onSelect={onSelect} />;
}
