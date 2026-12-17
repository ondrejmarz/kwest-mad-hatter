import { NavLink, useLocation } from 'react-router-dom';

import { useTranslation } from '../i18n/LocaleProvider';
import { cx } from '../lib/cx';

import { Badge } from './Badge';
import { Icon, type IconName } from './Icon';

export interface TabItem {
  readonly to: string;
  readonly label: string;
  readonly icon: IconName;
  /** What waits behind the tab; a number over the icon while above zero. */
  readonly badge?: number;
}

/**
 * The in-app tab bar: a rounded, see-through bar floating over the bottom of the screen, clear of
 * its edges. Icons only, so no language crowds it; each tab names itself to a screen reader and in
 * a tooltip. The current tab's icon takes the accent colour and a short line sits over it, sliding
 * from tab to tab, so a swipe between screens reads as one movement. A screen that is no tab (the
 * rules) lights none. Presentational: it takes resolved items, and the shell places it. With
 * `onSelect` a tap goes through the shell (which keeps the history short) instead of the link.
 */
export function TabBar({
  items,
  onSelect,
}: {
  items: readonly TabItem[];
  onSelect?: (to: string) => void;
}) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  // A screen opened from a tab (a player's coins) keeps that tab lit; one of no tab (the rules) none.
  const active = items.findIndex(
    (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
  );

  return (
    <nav
      aria-label={t('nav.main')}
      className="glass-bar pointer-events-auto mx-auto max-w-md rounded-card border border-border/70"
    >
      <div className="relative flex items-stretch">
        <span
          aria-hidden="true"
          className={cx(
            'pointer-events-none absolute left-0 top-[7px] flex justify-center transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none',
            active === -1 && 'opacity-0',
          )}
          style={{
            width: `${100 / items.length}%`,
            transform: `translateX(${Math.max(active, 0) * 100}%)`,
          }}
        >
          <span className="h-[3px] w-6 rounded-full bg-accent" />
        </span>
        {items.map((item, index) => {
          const badge = item.badge ?? 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end
              onClick={(event) => {
                // A modified click still opens the link the browser's way (a new tab, a window).
                const plain =
                  event.button === 0 &&
                  !event.metaKey &&
                  !event.ctrlKey &&
                  !event.shiftKey &&
                  !event.altKey;
                if (onSelect === undefined || !plain) return;
                event.preventDefault();
                onSelect(item.to);
              }}
              title={item.label}
              aria-label={
                badge > 0 ? t('nav.withCount', { label: item.label, count: badge }) : item.label
              }
              className="flex min-h-[56px] flex-1 items-center justify-center"
            >
              {() => (
                <span
                  className={cx(
                    'relative flex h-8 w-14 items-center justify-center transition-colors',
                    index === active ? 'text-accent' : 'text-content-muted',
                  )}
                >
                  <Icon name={item.icon} />
                  {badge > 0 && (
                    <Badge className="absolute right-1.5 top-0">{badge > 9 ? '9+' : badge}</Badge>
                  )}
                </span>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
