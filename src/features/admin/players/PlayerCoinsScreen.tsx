import { type FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { db } from '../../../data/firebase';
import { adjustCoins } from '../../../data/transactions/adjustCoins';
import { previewAdjustment } from '../../../domain/coins';
import type { Player } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { formatCoins } from '../../../i18n/plurals';
import { useOnlineStatus } from '../../../platform/connectivity/useOnlineStatus';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { CoinAmount } from '../../../ui/CoinAmount';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { useRoutePlayer, useSession, useTurnus } from '../../session';

import { CoinAdjustFields } from './CoinAdjustFields';
import { EMPTY_COIN_FORM, readCoinForm, readDelta, runCoinChange, submitLabel } from './coinForm';

const BACK = '/players';

/**
 * "Přidat nebo odebrat mince" (spec 9.4), a screen of its own from a player's card. Below the fields
 * it previews the new balance the way the transaction will floor it, saying how much really goes
 * when the group stops at zero, and the button names the change. A transaction needs a connection,
 * so offline it says so and waits. Done, it goes back to the players.
 */
export function PlayerCoinsScreen() {
  const { t } = useTranslation();
  const { role } = useSession();
  const { loading, player } = useRoutePlayer();
  if (role !== 'admin' || (!loading && player === null)) return <Navigate to={BACK} replace />;
  return (
    <SubScreen
      title={t('coinAdjust.title', { name: player?.name ?? '' })}
      backTo={BACK}
      loading={player === null}
      {...(player !== null ? { action: <CoinAmount amount={player.coins} /> } : {})}
    >
      {player !== null && <PlayerCoinsForm player={player} />}
    </SubScreen>
  );
}

function PlayerCoinsForm({ player }: { player: Player }) {
  const { t, locale } = useTranslation();
  const { turnus } = useSession();
  const turnusState = useTurnus();
  const online = useOnlineStatus();
  const goBack = useGoBack(BACK);
  const [form, setForm] = useState(EMPTY_COIN_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const settings = turnusState.status === 'ready' ? turnusState.data : null;
  const change = readCoinForm(form);
  // The preview follows the amount alone; the reason only holds back the button.
  const delta = readDelta(form);
  const preview =
    delta !== null && settings !== null
      ? previewAdjustment(player.coins, delta, settings.allowNegativeBalance)
      : null;

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (busy || change === null || turnus === null) return;
    setBusy(true);
    setError(null);
    const failure = await runCoinChange(
      () => adjustCoins(db, turnus.id, player.id, change.delta, change.note),
      t,
    );
    setBusy(false);
    if (failure === null) goBack();
    else setError(failure);
  };

  return (
    <Card>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <CoinAdjustFields value={form} onChange={setForm} />
        {delta !== null && preview !== null && (
          <div className="text-sm">
            <p className="text-content">
              {t('coinAdjust.newBalance', { coins: formatCoins(locale, preview.balance) })}
            </p>
            {delta < 0 && preview.applied > delta && preview.applied <= 0 && (
              <p className="text-warning">
                {t('coinAdjust.floored', { coins: formatCoins(locale, -preview.applied) })}
              </p>
            )}
          </div>
        )}
        {!online && <p className="text-sm text-content-muted">{t('coinAdjust.offline')}</p>}
        <FormError message={error} />
        <Button type="submit" disabled={!online || busy || change === null}>
          {submitLabel(form, t, locale)}
        </Button>
      </form>
    </Card>
  );
}
