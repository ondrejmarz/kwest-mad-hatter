import { lazy, Suspense, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { CardLayout } from '../../ui/CardLayout';
import { CoinAmount } from '../../ui/CoinAmount';
import { Spinner } from '../../ui/Spinner';
import { PlayerChips, selectPlayerFacts } from '../players';
import { useMyPlayer, usePurchases, useReservationCounts, useSession, useTurnus } from '../session';

import { LeaderboardDialog } from './LeaderboardDialog';
import { LedgerHistoryDialog } from './LedgerHistoryDialog';
import { LedgerHistory, LedgerStats } from './ledgerView';
import { ProfileCard } from './ProfileCard';
import { ProfilePlans } from './ProfilePlans';
import { usePlayerLedger } from './useLedgers';

// The admin block (`Profil+`) is lazily loaded so only admin devices pull the admin chunk. The
// dynamic import retries a few times — React caches a lazy rejection forever, so a transient
// network/service-worker blip would otherwise wedge the section until a full reload.
const ProfileAdminSection = lazy(async () => {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
    try {
      return { default: (await import('../admin')).ProfileAdminSection };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
});

/**
 * The player's own profile (spec 9.1) — one player card (identity + the plan cards, same shape as a
 * roster row plus the secret reservation/bids), then stats and a coin-history preview that opens the
 * full log. Available even without a character (a nudge to pick one in Hráči, zeroed stats, empty
 * history). When an admin turns on public profiles, the stats get a "Zobrazit více" leaderboard and
 * the full history a picker for any player's; admin actions fold in as `Profil+`.
 */
export function ProfileScreen() {
  const { t } = useTranslation();
  const { turnus, role } = useSession();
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

  // A plain text link (no `tap-target`, which is 44px tall) so a section doesn't grow when it appears.
  const showMore = (onClick: () => void) => (
    <button type="button" onClick={onClick} className="shrink-0 text-sm font-medium text-accent">
      {t('profile.showMore')}
    </button>
  );

  return (
    // A phone shows one column: the player, stats, history, then the admin block. From a tablet up
    // there are two, the player and the admin block beside stats and history. The column wrappers
    // dissolve on a phone (`contents`), so the cards keep that order there.
    <section className="flex flex-col gap-3 md:grid md:grid-cols-2 md:items-start">
      <div className="contents md:flex md:flex-col md:gap-3">
        <section className="rounded-2xl border border-border bg-surface-raised p-4">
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

        {role === 'admin' && (
          <div className="order-last md:order-none">
            <Suspense
              fallback={
                <div className="flex justify-center py-6">
                  <Spinner />
                </div>
              }
            >
              <ProfileAdminSection />
            </Suspense>
          </div>
        )}
      </div>

      <div className="contents md:flex md:flex-col md:gap-3">
        <ProfileCard
          title={t('ledger.statsTitle')}
          action={publicProfiles ? showMore(() => setLeaderboardOpen(true)) : undefined}
        >
          <LedgerStats entries={entries} />
        </ProfileCard>

        <ProfileCard
          title={t('ledger.historyTitle')}
          action={historyAvailable ? showMore(() => setHistoryOpen(true)) : undefined}
        >
          <LedgerHistory entries={entries} coins={coins} limit={4} />
        </ProfileCard>
      </div>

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
    </section>
  );
}
