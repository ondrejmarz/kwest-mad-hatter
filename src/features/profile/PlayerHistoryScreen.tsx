import { useState } from 'react';
import { Navigate } from 'react-router-dom';

import type { LedgerEntryDoc } from '../../data/schemas/ledger';
import type { Player } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Card } from '../../ui/Card';
import { CoinAmount } from '../../ui/CoinAmount';
import { Spinner } from '../../ui/Spinner';
import { SubScreen } from '../../ui/SubScreen';
import { useRoutePlayer, useSession, useTurnus } from '../session';

import { LedgerEmpty, LedgerHistory } from './ledgerView';
import { RevertAdjustDialog } from './RevertAdjustDialog';
import { usePlayerLedger } from './useLedgers';

const BACK = '/players';

/**
 * "Historie mincí" from a player's card (spec 9.1): the character's whole coin history, for an
 * organizer, for its own player, and for anyone while public profiles are on. An organizer can undo
 * an adjustment from here.
 */
export function PlayerHistoryScreen() {
  const { t } = useTranslation();
  const { role, uid } = useSession();
  const turnusState = useTurnus();
  const { loading, player } = useRoutePlayer();
  const publicProfiles =
    turnusState.status === 'ready' && turnusState.data ? turnusState.data.publicProfiles : false;
  const mine = player !== null && uid !== null && player.ownerUids.includes(uid);
  const allowed = role === 'admin' || mine || publicProfiles;
  if (
    (!loading && player === null) ||
    (player !== null && turnusState.status === 'ready' && !allowed)
  ) {
    return <Navigate to={BACK} replace />;
  }
  return (
    <SubScreen
      title={`${t('playerActions.history')}: ${player?.name ?? ''}`}
      backTo={BACK}
      loading={player === null}
      {...(player !== null ? { action: <CoinAmount amount={player.coins} /> } : {})}
    >
      {player !== null && <PlayerHistory player={player} canRevert={role === 'admin'} />}
    </SubScreen>
  );
}

function PlayerHistory({ player, canRevert }: { player: Player; canRevert: boolean }) {
  const { t } = useTranslation();
  const { turnus } = useSession();
  const ledger = usePlayerLedger(turnus?.id ?? null, player.id);
  const [reverting, setReverting] = useState<LedgerEntryDoc | null>(null);

  if (ledger.status === 'ready' && ledger.data.length === 0) return <LedgerEmpty kind="history" />;
  return (
    <Card>
      {ledger.status === 'error' ? (
        <p className="py-2 text-sm text-content-muted">{t('common.somethingWrong')}</p>
      ) : ledger.status === 'loading' ? (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      ) : (
        <LedgerHistory
          entries={ledger.data}
          coins={player.coins}
          showOpening
          {...(canRevert ? { onRevert: setReverting } : {})}
        />
      )}
      {reverting !== null && (
        <RevertAdjustDialog entry={reverting} player={player} onClose={() => setReverting(null)} />
      )}
    </Card>
  );
}
