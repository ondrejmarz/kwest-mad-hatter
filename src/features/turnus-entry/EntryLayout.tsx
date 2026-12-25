import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';

import type { Turnus } from '../../data/schemas/turnus';
import { useTranslation } from '../../i18n/LocaleProvider';
import { cx } from '../../lib/cx';
import { LongPress } from '../../ui/LongPress';
import { ScrollFade } from '../../ui/ScrollFade';
import { Spinner } from '../../ui/Spinner';
import { StatusBarCap } from '../../ui/StatusBarCap';
import { useSession } from '../session';

import { readInviteLink } from './inviteLink';

const OWNER_PATH = '/owner';

/**
 * Passed down to the entry screen (via the router Outlet) so joining a group can fade the entry
 * screen out before the app takes over and its tab bar rises.
 */
export interface EntryOutletContext {
  readonly beginEnter: (turnus: Turnus) => void;
}

/**
 * The pre-group shell (spec 3, 9): one screen with no tab bar, built like the board, and the rules
 * opened from it. Its header names the app on the left and carries the version and © on the right;
 * it scrolls with the page. A long press on the app's name opens "Správa aplikace" (spec 2). Also
 * the gate: a device that already belongs to its remembered turnus is sent straight in, so a
 * returning player never sees this screen, unless it opened an organizer invite link, which the
 * entry screen takes first, or the app owner's page.
 */
export function EntryLayout() {
  const { t } = useTranslation();
  const { uid, turnus, role, roleLoading, enterTurnus } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const mainRef = useRef<HTMLElement>(null);
  const [leaving, setLeaving] = useState(false);
  const inviteLink = readInviteLink(location.search);
  // The owner's page and the library and founding pages under it.
  const onOwnerPage =
    location.pathname === OWNER_PATH || location.pathname.startsWith(`${OWNER_PATH}/`);

  // Joining fades the entry screen out first (fast) and only then persists the group and goes in,
  // so the app's tab bar rises into an empty screen.
  const beginEnter = useCallback(
    (next: Turnus) => {
      if (leaving) return;
      setLeaving(true);
      window.setTimeout(() => {
        enterTurnus({ id: next.id, slug: next.slug, name: next.name });
        void navigate('/', { replace: true });
      }, 160);
    },
    [leaving, enterTurnus, navigate],
  );

  const context = useMemo<EntryOutletContext>(() => ({ beginEnter }), [beginEnter]);

  // The rules and the home share the one scrolling `main`; each opens at its top, and so does each
  // step of the founding wizard (`?step=`).
  useLayoutEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [location.pathname, location.search]);

  // Still booting, or resolving the remembered turnus's role — hold on a spinner rather than flash
  // the picker before redirecting a returning member in.
  if (uid === null || (turnus !== null && roleLoading)) {
    return (
      <div className="flex min-h-full items-center justify-center bg-surface">
        <Spinner />
      </div>
    );
  }
  // A device that already belongs somewhere skips the entry screen entirely, unless it came to
  // redeem an organizer invite (maybe for another group, maybe to step up in this one) or to open
  // the app owner's page by its link (an owner playing in a group leaves it to reach the entry
  // screen's row, and comes back without the code).
  if (role !== null && inviteLink === null && !onOwnerPage) return <Navigate to="/" replace />;

  return (
    // Mirrors AppLayout: one viewport tall, only `main` scrolls, the content in a capped, centred
    // column. Nothing stays fixed but the status-bar cap.
    <div className="flex h-full flex-col overflow-hidden bg-surface">
      <StatusBarCap />
      <div className="safe-top shrink-0 bg-surface" />
      <div className="relative min-h-0 flex-1">
        <main
          ref={mainRef}
          className={cx(
            'h-full overflow-y-auto overflow-x-hidden overscroll-contain px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-4 transition-opacity duration-150',
            leaving && 'opacity-0',
          )}
        >
          <div className="mx-auto max-w-6xl">
            <header className="mb-4 flex items-start justify-between gap-3">
              <span className="text-2xl font-bold text-content">
                {/* A long press on the app's name opens the app owner's page (spec 2). */}
                <LongPress
                  onLongPress={() => {
                    if (!onOwnerPage)
                      void navigate(OWNER_PATH, { state: { from: location.pathname } });
                  }}
                >
                  {t('appName')}
                </LongPress>
              </span>
              <span className="flex flex-col items-end pt-0.5 text-right text-xs tabular-nums text-content-muted">
                <span>v{__APP_VERSION__}</span>
                <span>©2026 Ondřej März</span>
              </span>
            </header>
            <div key={location.pathname}>
              <Outlet context={context} />
            </div>
          </div>
        </main>
        <ScrollFade scrollRef={mainRef} edge="top" />
        <ScrollFade scrollRef={mainRef} edge="bottom" />
      </div>
    </div>
  );
}
