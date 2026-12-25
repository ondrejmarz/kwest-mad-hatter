import { useState } from 'react';

import { db } from '../../data/firebase';
import type { LedgerEntryDoc } from '../../data/schemas/ledger';
import { revertAdjustment } from '../../data/transactions/revertAdjustment';
import type { DomainError } from '../../domain/errors';
import { planRevert } from '../../domain/ledger';
import type { Player } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { formatCoins } from '../../i18n/plurals';
import type { TranslationKey } from '../../i18n/translate';
import { useOnlineStatus } from '../../platform/connectivity/useOnlineStatus';
import { Button } from '../../ui/Button';
import { CoinAmount } from '../../ui/CoinAmount';
import { Dialog } from '../../ui/Dialog';
import { FormError } from '../../ui/FormError';
import { useSession, useTurnus } from '../session';

/** Why an undo can't go through, for the sentence the dialog shows. */
function refusalKey(error: DomainError): TranslationKey {
  switch (error.code) {
    case 'REQUIRES_ONLINE':
      return 'coinAdjust.offline';
    case 'NOTHING_TO_REVERT':
      return 'ledger.revertNothing';
    case 'ADJUSTMENT_ALREADY_REVERTED':
    case 'ADJUSTMENT_IS_REVERT':
    case 'NOT_AN_ADJUSTMENT':
      return 'ledger.alreadyReverted';
    default:
      return 'common.somethingWrong';
  }
}

/**
 * Confirms undoing an organizer's adjustment (spec 9.4). It says up front what the undo will do to
 * the balance now, and when the floor lets only part of a bonus go back because the player has spent
 * it since. The undo is a new entry, worded "Vráceno: <the original note>"; nothing is deleted.
 */
export function RevertAdjustDialog({
  entry,
  player,
  onClose,
}: {
  entry: LedgerEntryDoc;
  player: Player;
  onClose: () => void;
}) {
  const { t, locale } = useTranslation();
  const { turnus } = useSession();
  const turnusState = useTurnus();
  const online = useOnlineStatus();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const settings = turnusState.status === 'ready' ? turnusState.data : null;
  const plan = planRevert(entry, player.coins, settings?.allowNegativeBalance ?? true);
  const original = entry.kind === 'adjust' ? entry.note.trim() : '';
  const name = player.name;

  const consequence = (): string => {
    if (!plan.ok) return t(refusalKey(plan.error), { name });
    const { delta, applied } = plan.value;
    if (delta > 0)
      return t('ledger.revertGive', { name, coins: formatCoins(locale, applied, 'accusative') });
    if (applied === delta) {
      return t('ledger.revertTake', { name, coins: formatCoins(locale, -applied, 'accusative') });
    }
    return t('ledger.revertPartial', {
      name,
      balance: formatCoins(locale, player.coins, 'accusative'),
      coins: formatCoins(locale, -applied),
    });
  };

  const revert = async (): Promise<void> => {
    if (busy || turnus === null || !plan.ok) return;
    setBusy(true);
    setError(null);
    const note =
      original !== '' ? t('ledger.revertNote', { note: original }) : t('ledger.revertNoteBare');
    try {
      const result = await revertAdjustment(db, turnus.id, player.id, entry.id, note);
      setBusy(false);
      if (result.ok) onClose();
      else setError(t(refusalKey(result.error), { name }));
    } catch {
      setBusy(false);
      setError(t('common.somethingWrong'));
    }
  };

  return (
    <Dialog open onClose={onClose} title={t('ledger.revertTitle')}>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3 rounded-inner border border-border bg-surface p-3">
          <span className="min-w-0">
            <span className="block truncate text-sm text-content">{t('ledger.adjust')}</span>
            {original !== '' && (
              <span className="block truncate text-xs text-content-muted">{original}</span>
            )}
          </span>
          <CoinAmount amount={entry.delta} signed />
        </div>
        <p className={plan.ok ? 'text-sm text-content' : 'text-sm text-warning'}>{consequence()}</p>
        {plan.ok && <p className="text-sm text-content-muted">{t('ledger.revertKeeps')}</p>}
        {!online && <p className="text-sm text-content-muted">{t('coinAdjust.offline')}</p>}
        <FormError message={error} />
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            className="flex-1"
            disabled={!online || busy || !plan.ok}
            onClick={() => void revert()}
          >
            {t('ledger.revertConfirm')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
