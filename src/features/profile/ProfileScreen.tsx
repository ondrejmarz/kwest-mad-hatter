import { Suspense, useState } from 'react';
import { useNavigate } from 'react-router-dom';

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
  usePurchases,
  useReservationCounts,
  useSession,
  useShell,
  useTurnus,
} from '../session';

import { CharacterSection } from './CharacterSection';
import { LeaderboardDialog } from './LeaderboardDialog';
import { LedgerHistoryDialog } from './LedgerHistoryDialog';
import { LedgerHistory, LedgerStats } from './ledgerView';
import { ProfilePlans } from './ProfilePlans';
import { usePlayerLedger } from './useLedgers';

// The organizer's list comes from the admin chunk, so only admin devices load it.
const OrganizerSection = lazyWithRetry(async () => (await import('../admin')).OrganizerSection);

/**
 * The player's own profile (spec 9.1): the player card (identity, then what they do this round and
 * have lined up for the next, the secret parts included), the stats and a coin-history preview that
 * opens the full log, then the app and the group (language, rules, installing, leaving) and, for an
 * organizer, their own list. Available even without a character (a nudge to pick one among the
 * players, zeroed stats, empty history). When an admin turns on public profiles, the stats get a
 * leaderboard and the full history a picker for any player's.
 */
export function ProfileScreen() {
  const { t } = useTranslation();
  const { turnus, role } = useSession();
  const { beginLeave } = useShell();
  const navigate = useNavigate();
  const myPlayer = useMyPlayer();
  const turnusState = useTurnus();
  const purchasesState = usePurchases();
  const countsState = useReservationCounts();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);

  // Without a character there is no own ledger to read; it reads as an empty history.
  const ledger = usePlayerLedger(turnus?.id ?? null, myPlayer?.id ?? null);
  const entries = ledger.status === 'ready' ? ledger.data : [];
  const coins = myPlayer?.coins ?? 0;
  const publicProfiles =
    turnusState.status === 'ready' && turnusState.data !== null
      ? turnusState.data.publicProfiles
      : false;
  // The full history is worth opening once there is something in it, or anyone else's to pick.
  const historyAvailable = entries.length > 0 || publicProfiles;
  // A dialog whose view an admin just switched off closes for good, instead of popping back up
  // when public profiles are turned on again.
  if (leaderboardOpen && !publicProfiles) setLeaderboardOpen(false);
  if (historyOpen && !historyAvailable) setHistoryOpen(false);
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
    // A phone shows one column: the player, stats, history, then the app and the organizer's list.
    // From a tablet up there are two, the player and the lists beside stats and history. The column
    // wrappers dissolve on a phone (`contents`), and `order-last` moves the lists down there.
    <div className="flex flex-col gap-6 md:grid md:grid-cols-2 md:items-start">
      <div className="contents md:flex md:flex-col md:gap-6">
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

        {myPlayer !== null && (
          <div className="order-last md:order-none">
            <CharacterSection player={myPlayer} />
          </div>
        )}

        <Section title={t('profile.appSection')} className="order-last md:order-none">
          <div className="divide-y divide-border rounded-card border border-border bg-surface-raised">
            <AppMenuRows rulesPath="/rules" />
            <MenuRow icon="leave" label={t('profile.leave')} danger onClick={beginLeave} />
          </div>
        </Section>

        {role === 'admin' && (
          <div className="order-last md:order-none">
            <Suspense
              fallback={
                <div className="flex justify-center py-6">
                  <Spinner />
                </div>
              }
            >
              <OrganizerSection />
            </Suspense>
          </div>
        )}
      </div>

      <div className="contents md:flex md:flex-col md:gap-6">
        <Section
          title={t('ledger.statsTitle')}
          actions={
            publicProfiles
              ? [{ label: t('profile.showMore'), onClick: () => setLeaderboardOpen(true) }]
              : []
          }
        >
          <div className="rounded-card border border-border bg-surface-raised p-4">
            <LedgerStats entries={entries} />
          </div>
        </Section>

        <Section
          title={t('ledger.historyTitle')}
          actions={
            historyAvailable
              ? [{ label: t('profile.showMore'), onClick: () => setHistoryOpen(true) }]
              : []
          }
        >
          <div className="rounded-card border border-border bg-surface-raised px-4 py-2">
            <LedgerHistory entries={entries} coins={coins} limit={3} />
          </div>
        </Section>
      </div>

      <p className="order-last text-center text-xs tabular-nums text-content-muted md:col-span-2">
        {t('about.version', { version: __APP_VERSION__ })}
      </p>

      {historyOpen && (
        <LedgerHistoryDialog
          myPlayer={myPlayer}
          myEntries={entries}
          publicProfiles={publicProfiles}
          onClose={() => setHistoryOpen(false)}
        />
      )}
      {leaderboardOpen && (
        <LeaderboardDialog
          viewerId={myPlayer?.id ?? null}
          onClose={() => setLeaderboardOpen(false)}
        />
      )}
    </div>
  );
}
