import { useState } from 'react';

import type { LedgerEntryDoc } from '../../data/schemas/ledger';
import { useTranslation } from '../../i18n/LocaleProvider';
import { byName } from '../../lib/collator';
import { Card } from '../../ui/Card';
import { Select } from '../../ui/Select';
import { Spinner } from '../../ui/Spinner';
import { SubScreen } from '../../ui/SubScreen';
import { useMyPlayer, usePlayers, useSession, useTurnus } from '../session';

import { LedgerEmpty, LedgerHistory } from './ledgerView';
import { RevertAdjustDialog } from './RevertAdjustDialog';
import { usePlayerLedger } from './useLedgers';

const BACK = '/profile';

/**
 * The full coin history (spec 9.1), "Zobrazit více" on the profile's preview, a screen of its own
 * under Profil. With public profiles on, a picker top right opens any player's history. It starts on
 * the viewer's own, or on the first player by name when they have no character; with public
 * profiles off it shows the own history only. An organizer can undo an adjustment from here,
 * whoever's history it is.
 */
export function HistoryScreen() {
  const { t } = useTranslation();
  const { turnus, role } = useSession();
  const turnusState = useTurnus();
  const myPlayer = useMyPlayer();
  const playersState = usePlayers();
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [reverting, setReverting] = useState<LedgerEntryDoc | null>(null);

  const publicProfiles =
    turnusState.status === 'ready' && turnusState.data !== null
      ? turnusState.data.publicProfiles
      : false;
  const players =
    publicProfiles && playersState.status === 'ready'
      ? playersState.data
          .filter((player) => player.status === 'approved')
          .sort(byName((player) => player.name))
      : [];
  const shownId = publicProfiles
    ? (pickedId ?? myPlayer?.id ?? players[0]?.id ?? null)
    : (myPlayer?.id ?? null);
  const shown =
    myPlayer !== null && shownId === myPlayer.id
      ? myPlayer
      : (players.find((player) => player.id === shownId) ?? null);
  const ledger = usePlayerLedger(turnus?.id ?? null, shown?.id ?? null);

  return (
    <SubScreen
      title={t('ledger.historyTitle')}
      backTo={BACK}
      {...(players.length > 0
        ? {
            action: (
              <Select
                value={shownId ?? ''}
                onChange={(event) => setPickedId(event.target.value)}
                aria-label={t('profile.pickPlayer')}
              >
                {players.map((player) => (
                  <option key={player.id} value={player.id}>
                    {player.name}
                  </option>
                ))}
              </Select>
            ),
          }
        : {})}
    >
      {ledger.status === 'ready' && ledger.data.length === 0 ? (
        <LedgerEmpty kind="history" />
      ) : (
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
              coins={shown?.coins ?? 0}
              showOpening
              {...(role === 'admin' ? { onRevert: setReverting } : {})}
            />
          )}
        </Card>
      )}
      {reverting !== null && shown !== null && (
        <RevertAdjustDialog entry={reverting} player={shown} onClose={() => setReverting(null)} />
      )}
    </SubScreen>
  );
}
