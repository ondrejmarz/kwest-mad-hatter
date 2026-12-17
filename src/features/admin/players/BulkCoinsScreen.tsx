import { type FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { db } from '../../../data/firebase';
import {
  adjustCoinsMany,
  MAX_BULK_ADJUST_PLAYERS,
} from '../../../data/transactions/adjustCoinsMany';
import { previewAdjustment } from '../../../domain/coins';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { formatCoins, formatPlayersDative } from '../../../i18n/plurals';
import { byName } from '../../../lib/collator';
import { useOnlineStatus } from '../../../platform/connectivity/useOnlineStatus';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { ChoicePills } from '../../../ui/ChoicePills';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { usePlayers, useSession, useTurnus } from '../../session';

import { CoinAdjustFields } from './CoinAdjustFields';
import {
  EMPTY_COIN_FORM,
  parseAmount,
  readCoinForm,
  readDelta,
  runCoinChange,
  submitLabel,
} from './coinForm';

const BACK = '/profile';

/**
 * "Mince více hráčům" (spec 9.4): one change for the chosen approved players at once, say a bonus
 * for the whole group or a fix after a wrong evaluation. The same fields as one player's coins; below
 * them a summary of who gets what, and how many the zero floor would spare part of a removal.
 */
export function BulkCoinsScreen() {
  const { t, locale } = useTranslation();
  const { turnus, role } = useSession();
  const turnusState = useTurnus();
  const playersState = usePlayers();
  const online = useOnlineStatus();
  const goBack = useGoBack(BACK);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [form, setForm] = useState(EMPTY_COIN_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (role !== 'admin') return <Navigate to={BACK} replace />;

  const players =
    playersState.status === 'ready'
      ? playersState.data
          .filter((player) => player.status === 'approved')
          .sort(byName((player) => player.name))
      : [];
  const chosen = players.filter((player) => selected.includes(player.id));
  const settings = turnusState.status === 'ready' ? turnusState.data : null;
  const change = readCoinForm(form);
  const amount = parseAmount(form.amount);
  const tooMany = chosen.length > MAX_BULK_ADJUST_PLAYERS;
  const delta = readDelta(form);
  const spared =
    delta !== null && delta < 0 && settings !== null
      ? chosen.filter(
          (player) =>
            previewAdjustment(player.coins, delta, settings.allowNegativeBalance).applied > delta,
        ).length
      : 0;
  const summary =
    chosen.length > 0 && amount !== null
      ? t(form.direction === 'add' ? 'coinAdjust.summaryAdd' : 'coinAdjust.summaryRemove', {
          coins: formatCoins(locale, amount, 'accusative'),
          players: formatPlayersDative(locale, chosen.length),
        })
      : null;

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (busy || turnus === null || change === null || chosen.length === 0 || tooMany) return;
    setBusy(true);
    setError(null);
    const ids = chosen.map((player) => player.id);
    const failure = await runCoinChange(
      () => adjustCoinsMany(db, turnus.id, ids, change.delta, change.note),
      t,
    );
    setBusy(false);
    if (failure === null) goBack();
    else setError(failure);
  };

  return (
    <SubScreen
      title={t('coinAdjust.bulkTitle')}
      backTo={BACK}
      loading={playersState.status === 'loading'}
    >
      <Card>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <ChoicePills
              label={t('coinAdjust.players')}
              options={players.map((player) => ({ id: player.id, label: player.name }))}
              selected={selected}
              max={players.length}
              onChange={setSelected}
            />
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setSelected(players.map((player) => player.id))}
                className="text-sm font-medium text-accent"
              >
                {t('coinAdjust.selectAll')}
              </button>
              <button
                type="button"
                onClick={() => setSelected([])}
                className="text-sm font-medium text-accent"
              >
                {t('coinAdjust.clearSelection')}
              </button>
            </div>
          </div>
          <CoinAdjustFields value={form} onChange={setForm} />
          {(summary !== null || spared > 0) && (
            <div className="text-sm">
              {summary !== null && <p className="text-content">{summary}</p>}
              {spared > 0 && (
                <p className="text-warning">{t('coinAdjust.bulkFloored', { count: spared })}</p>
              )}
            </div>
          )}
          {tooMany && (
            <FormError message={t('coinAdjust.tooMany', { max: MAX_BULK_ADJUST_PLAYERS })} />
          )}
          {!online && <p className="text-sm text-content-muted">{t('coinAdjust.offline')}</p>}
          <FormError message={error} />
          <Button
            type="submit"
            disabled={!online || busy || change === null || chosen.length === 0 || tooMany}
          >
            {submitLabel(form, t, locale)}
          </Button>
        </form>
      </Card>
    </SubScreen>
  );
}
