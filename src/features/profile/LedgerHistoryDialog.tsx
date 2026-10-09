import { useState } from 'react';

import type { LedgerEntryDoc } from '../../data/schemas/ledger';
import type { Player } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { byName } from '../../lib/collator';
import { Dialog } from '../../ui/Dialog';
import { Select } from '../../ui/Select';
import { Spinner } from '../../ui/Spinner';
import { usePlayers, useSession } from '../session';

import { LedgerHistory } from './ledgerView';
import { usePlayerLedger } from './useLedgers';

/**
 * The full, scrollable coin history (spec 9.1) — the profile card shows only a preview. With public
 * profiles on, a picker top right opens any player's history. It starts on the viewer's own, or on
 * the first player by name when they have no character; turning public profiles off falls back to
 * the own history.
 */
export function LedgerHistoryDialog({
  myPlayer,
  myEntries,
  publicProfiles,
  onClose,
}: {
  myPlayer: Player | null;
  myEntries: readonly LedgerEntryDoc[];
  publicProfiles: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { turnus } = useSession();
  const playersState = usePlayers();
  const [pickedId, setPickedId] = useState<string | null>(null);

  const players =
    publicProfiles && playersState.status === 'ready'
      ? playersState.data
          .filter((player) => player.status === 'approved')
          .sort(byName((player) => player.name))
      : [];
  const shownId = publicProfiles
    ? (pickedId ?? myPlayer?.id ?? players[0]?.id ?? null)
    : (myPlayer?.id ?? null);
  const mine = myPlayer !== null && shownId === myPlayer.id;
  const shown = mine ? myPlayer : (players.find((player) => player.id === shownId) ?? null);
  // The own ledger is already live on the profile; only someone else's needs its own listener.
  const otherLedger = usePlayerLedger(turnus?.id ?? null, mine ? null : (shown?.id ?? null));
  const entries = mine ? myEntries : otherLedger.status === 'ready' ? otherLedger.data : [];

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('ledger.historyTitle')}
      action={
        players.length > 0 ? (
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
        ) : undefined
      }
    >
      {otherLedger.status === 'error' ? (
        <p className="py-2 text-sm text-content-muted">{t('common.somethingWrong')}</p>
      ) : otherLedger.status === 'loading' ? (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      ) : (
        <LedgerHistory entries={entries} coins={shown?.coins ?? 0} showOpening />
      )}
    </Dialog>
  );
}
