import { Suspense } from 'react';

import { useTranslation } from '../../i18n/LocaleProvider';
import { lazyWithRetry } from '../../platform/lazyWithRetry';
import { Button } from '../../ui/Button';
import { CardLayout } from '../../ui/CardLayout';
import { CoinAmount } from '../../ui/CoinAmount';
import { MenuRow } from '../../ui/MenuRow';
import { Section } from '../../ui/Section';
import { Spinner } from '../../ui/Spinner';
import { AppMenuRows } from '../app-menu';
import { PlayerChips, selectPlayerFacts } from '../players';
import {
  useMyPlayer,
  useOpenScreen,
  usePurchases,
  useReservationCounts,
  useSession,
  useShell,
  useTurnus,
  useTabNavigate,
} from '../session';

import { CharacterSection } from './CharacterSection';
import { LedgerEmpty, LedgerHistory, LedgerStats } from './ledgerView';
import { ProfilePlans } from './ProfilePlans';
import { usePlayerLedger } from './useLedgers';

// The organizer's list comes from the admin chunk, so only admin devices load it.
const OrganizerSection = lazyWithRetry(async () => (await import('../admin')).OrganizerSection);

/**
 * The player's own profile (spec 9.1): the player card (identity, then what they do this round and
 * have lined up for the next, the secret parts included), the stats and a coin-history preview that
 * opens the full log, then the character's menu, the organizer's own list for an organizer, the app
 * menu shared with the entry screen (language, rules, installing, "O aplikaci") and, on a card of
 * its own, leaving the group. Available even without a character (a nudge to pick one among the
 * players, zeroed stats, empty history). "Zobrazit více" opens the full history on a screen of its
 * own; when an organizer turns on public profiles, the stats get a leaderboard screen and the full
 * history a picker for any player's.
 */
export function ProfileScreen() {
  const { t } = useTranslation();
  const { turnus, role } = useSession();
  const { beginLeave } = useShell();
  const navigate = useTabNavigate();
  const myPlayer = useMyPlayer();
  const turnusState = useTurnus();
  const purchasesState = usePurchases();
  const countsState = useReservationCounts();
  const openScreen = useOpenScreen();

  // Without a character there is no own ledger to read; it reads as an empty history.
  const ledger = usePlayerLedger(turnus?.id ?? null, myPlayer?.id ?? null);
  const entries = ledger.status === 'ready' ? ledger.data : [];
  const noEntries = ledger.status !== 'loading' && entries.length === 0;
  const coins = myPlayer?.coins ?? 0;
  const publicProfiles =
    turnusState.status === 'ready' && turnusState.data !== null
      ? turnusState.data.publicProfiles
      : false;
  // The full history is worth opening once there is something in it, or anyone else's to pick.
  const historyAvailable = entries.length > 0 || publicProfiles;
  const currentDay =
    turnusState.status === 'ready' && turnusState.data !== null
      ? turnusState.data.currentDay
      : null;
  const { won, targetedBy } =
    myPlayer !== null && purchasesState.status === 'ready'
      ? selectPlayerFacts(purchasesState.data, myPlayer.id, currentDay)
      : { won: [], targetedBy: [] };
  const hasReservation =
    myPlayer !== null && countsState.status === 'ready' && countsState.data !== null
      ? countsState.data.players[myPlayer.id] === true
      : false;

  return (
    // A phone shows one column: the player, stats and history, then the menus (the character, the
    // organizer's list, the app) and leaving the group last. From a tablet up the same two halves
    // stand side by side, the player's own on the left and the menus on the right.
    <div className="flex flex-col gap-6 md:grid md:grid-cols-2 md:items-start">
      <div className="flex flex-col gap-6">
        <section className="rounded-card border border-border bg-surface-raised p-4">
          {myPlayer !== null ? (
            <>
              <CardLayout
                title={myPlayer.name}
                topRight={<CoinAmount amount={myPlayer.coins} />}
                chips={
                  <PlayerChips
                    player={myPlayer}
                    mine
                    won={won}
                    targetedBy={targetedBy}
                    hasReservation={hasReservation}
                  />
                }
              />
              <div className="mt-3 flex flex-col gap-2">
                <ProfilePlans player={myPlayer} />
              </div>
            </>
          ) : (
            <>
              <p className="font-semibold text-content">{t('profile.noCharacter')}</p>
              <p className="mt-1 text-sm text-content-muted">{t('profile.noCharacterHint')}</p>
              <Button variant="secondary" className="mt-3" onClick={() => navigate('/players')}>
                {t('profile.goToPlayers')}
              </Button>
            </>
          )}
        </section>

        <Section
          title={t('ledger.statsTitle')}
          actions={
            publicProfiles
              ? [{ label: t('profile.showMore'), onClick: () => openScreen('/profile/stats') }]
              : []
          }
        >
          {noEntries ? (
            <LedgerEmpty kind="stats" />
          ) : (
            <div className="rounded-card border border-border bg-surface-raised p-4">
              <LedgerStats entries={entries} />
            </div>
          )}
        </Section>

        <Section
          title={t('ledger.historyTitle')}
          actions={
            historyAvailable
              ? [{ label: t('profile.showMore'), onClick: () => openScreen('/profile/history') }]
              : []
          }
        >
          {noEntries ? (
            <LedgerEmpty kind="history" />
          ) : (
            <div className="rounded-card border border-border bg-surface-raised px-4 py-2">
              {ledger.status === 'loading' ? (
                <div className="flex justify-center py-4">
                  <Spinner />
                </div>
              ) : (
                <LedgerHistory entries={entries} coins={coins} limit={3} />
              )}
            </div>
          )}
        </Section>
      </div>

      <div className="flex flex-col gap-6">
        {myPlayer !== null && <CharacterSection player={myPlayer} />}

        {role === 'admin' && (
          <Suspense
            fallback={
              <div className="flex justify-center py-6">
                <Spinner />
              </div>
            }
          >
            <OrganizerSection />
          </Suspense>
        )}

        {/* The same menu as the entry screen's "Aplikace" (spec 9), minus the app owner's page,
            which opens from there only. */}
        <Section title={t('profile.appSection')}>
          <div className="divide-y divide-border rounded-card border border-border bg-surface-raised">
            <AppMenuRows rulesPath="/rules" aboutPath="/about" />
          </div>
        </Section>

        <div className="rounded-card border border-border bg-surface-raised">
          <MenuRow icon="leave" label={t('profile.leave')} danger onClick={beginLeave} />
        </div>
      </div>

      <p className="text-center text-xs tabular-nums text-content-muted md:col-span-2">
        {t('about.version', { version: __APP_VERSION__ })}
      </p>
    </div>
  );
}
