import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';

import { AdminUnlockGesture } from '../features/admin/unlock/AdminUnlockGesture';
import { useInbox } from '../features/inbox';
import { type ShellContext, useSession, useTabNavigate } from '../features/session';
import { useTranslation } from '../i18n/LocaleProvider';
import type { TranslationKey } from '../i18n/translate';
import { cx } from '../lib/cx';
import { useOnlineStatus } from '../platform/connectivity/useOnlineStatus';
import {
  settleSwipe,
  type SwipeDirection,
  useHorizontalSwipe,
} from '../platform/gestures/useHorizontalSwipe';
import { ConnectionBanner } from '../ui/ConnectionBanner';
import { NavBar, navItems } from '../ui/NavBar';
import { ScrollFade } from '../ui/ScrollFade';
import { StatusBarCap } from '../ui/StatusBarCap';

/**
 * The screen's heading: its tab's name. The rules and "O aplikaci", which open from the profile,
 * head themselves.
 */
function titleKey(pathname: string): TranslationKey | null {
  return navItems().find((item) => item.to === pathname)?.labelKey ?? null;
}

export function AppLayout() {
  const { t } = useTranslation();
  const online = useOnlineStatus();
  const { switchTurnus } = useSession();
  const { count } = useInbox();
  const location = useLocation();
  const navigationType = useNavigationType();
  const goToTab = useTabNavigate();

  const mainRef = useRef<HTMLElement>(null);
  const dragRef = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false);
  // The tab a swipe is heading to and from which side, so it glides in from there. Cleared once it
  // has, and by a tap on the tab bar, which only switches.
  const [arrival, setArrival] = useState<{ path: string; dir: SwipeDirection } | null>(null);

  // Every screen shares the one scrolling `main`, so a new screen would open at the scroll offset
  // the last one was left at, its heading out of sight. Each one starts at the top instead, except a
  // screen returned to by back (from a player's coins to the players), which gets back the place it
  // was left at. A screen thrown out by a swipe waits off to the side until here, so it never
  // flashes back before paint.
  const scrollPositions = useRef(new Map<string, number>());
  const entryKey = useRef(location.key);
  useLayoutEffect(() => {
    entryKey.current = location.key;
    const saved = navigationType === 'POP' ? scrollPositions.current.get(location.key) : undefined;
    mainRef.current?.scrollTo({ top: saved ?? 0 });
    settleSwipe(dragRef.current);
  }, [location.pathname, location.key, navigationType]);

  // Tab order mirrors the NavBar exactly, so a swipe steps to the visually adjacent tab.
  const tabs = useMemo(() => navItems().map((item) => item.to), []);
  const currentIndex = tabs.indexOf(location.pathname);

  useHorizontalSwipe(dragRef, {
    enabled: currentIndex !== -1,
    hasNeighbor: (dir) =>
      dir === 'next' ? currentIndex >= 0 && currentIndex < tabs.length - 1 : currentIndex > 0,
    onCommit: (dir) => {
      const target = tabs[currentIndex + (dir === 'next' ? 1 : -1)];
      if (target === undefined) return;
      setArrival({ path: target, dir });
      goToTab(target);
    },
  });

  // Where a screen puts its own buttons, at the right of its heading (`HeadingActions`). Each route
  // lays out a heading of its own, so the place is new with every screen.
  const [headingActions, setHeadingActions] = useState<HTMLElement | null>(null);

  // Leaving folds the tab bar away first (fast) and only then drops back to the group picker.
  const shell = useMemo<ShellContext>(
    () => ({
      beginLeave: () => {
        setLeaving(true);
        window.setTimeout(switchTurnus, 160);
      },
      headingActions,
    }),
    [switchTurnus, headingActions],
  );

  const selectTab = useCallback(
    (to: string) => {
      setArrival(null);
      goToTab(to);
    },
    [goToTab],
  );

  const swipeDir = arrival?.path === location.pathname ? arrival.dir : undefined;
  const swipeInClass =
    swipeDir === 'next' ? 'swipe-in-right' : swipeDir === 'prev' ? 'swipe-in-left' : undefined;
  const heading = titleKey(location.pathname);

  return (
    // The shell is exactly one viewport tall and only `main` scrolls, so nothing rides the iOS
    // rubber-band. There is no header: each screen opens with its own heading, which scrolls away
    // with it. The tab bar floats over the bottom of the scrolling area (absolute in a box that
    // never scrolls, not `position: fixed`), and the end of every screen scrolls out from under it.
    // On a wide screen the content keeps a capped, centred column.
    <div className="flex h-full flex-col overflow-hidden bg-surface">
      <StatusBarCap />
      <div className="safe-top z-20 shrink-0 bg-surface">
        <ConnectionBanner online={online} message={t('connection.offline')} />
      </div>
      <div className="relative min-h-0 flex-1">
        {/* Only this area scrolls. `overflow-x-hidden` clips the content while it slides under a swipe. */}
        <main
          ref={mainRef}
          onScroll={(event) =>
            scrollPositions.current.set(entryKey.current, event.currentTarget.scrollTop)
          }
          className="pb-nav h-full overflow-y-auto overflow-x-hidden overscroll-contain px-4 pt-4"
        >
          {/* The whole page content tracks a horizontal swipe; the keyed inner glides in on arrival. */}
          <div ref={dragRef} className="mx-auto min-h-full max-w-6xl will-change-transform">
            <div
              key={location.pathname}
              className={swipeInClass}
              onAnimationEnd={(event) => {
                if (event.target === event.currentTarget) setArrival(null);
              }}
            >
              {heading !== null && (
                // As tall as the heading's toolbar (44px buttons in a bordered capsule), so a tab with
                // buttons and one without put their content at the same height.
                <div className="mb-4 flex min-h-[2.875rem] items-center justify-between gap-3">
                  <h1 className="min-w-0 text-2xl font-bold text-content">
                    {/* A long press on the heading reveals the hidden admin unlock (spec 3c). */}
                    <AdminUnlockGesture>{t(heading)}</AdminUnlockGesture>
                  </h1>
                  <div ref={setHeadingActions} className="flex shrink-0 empty:hidden" />
                </div>
              )}
              <Outlet context={shell} />
            </div>
          </div>
        </main>
        <ScrollFade scrollRef={mainRef} edge="top" />
        <ScrollFade scrollRef={mainRef} edge="bottom" />
        {/* The tab bar rises from the bottom edge on entry and drops back fast on leave. */}
        <div
          className={cx(
            'nav-float pointer-events-none absolute inset-x-0 bottom-0 z-20 px-4',
            leaving ? 'bottom-nav-out' : 'bottom-nav-in',
          )}
        >
          <NavBar boardBadge={count} onSelect={selectTab} />
        </div>
      </div>
    </div>
  );
}
