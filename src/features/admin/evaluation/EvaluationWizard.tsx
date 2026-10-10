import { useEffect, useMemo, useRef, useState } from 'react';

import { db } from '../../../data/firebase';
import { subscribeAllReservations } from '../../../data/repositories/reservations';
import { subscribeAllBids } from '../../../data/repositories/rewardBids';
import { toTurnusSettings, type Turnus } from '../../../data/schemas/turnus';
import type { Subscription } from '../../../data/subscriptions';
import { runRollover } from '../../../data/transactions/runRollover';
import { resolveRollover } from '../../../domain/rollover';
import type { PreviewSettlement, RolloverInput, RolloverResult } from '../../../domain/rollover';
import type { Player, Reservation, Reward, RewardBid, Task } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { byName } from '../../../lib/collator';
import { Button } from '../../../ui/Button';
import { FormError } from '../../../ui/FormError';
import { Spinner } from '../../../ui/Spinner';

import { AuctionStep } from './AuctionStep';
import { CompletionStep } from './CompletionStep';
import { reservationRows } from './reservationRows';
import { ReservationStep } from './ReservationStep';
import { useEvaluationTicks } from './useEvaluationTicks';
import { WizardSteps } from './WizardSteps';

const STEPS = ['eval.stepTasks', 'eval.stepRewards', 'eval.stepReservations'] as const;
const LAST_STEP = STEPS.length - 1;

function safeResolve(input: RolloverInput): RolloverResult | null {
  try {
    return resolveRollover(input);
  } catch {
    return null;
  }
}

/**
 * Round evaluation in three steps (spec 6), in the order the evaluation itself runs: tick who
 * completed their task, check who takes which reward, then check who gets which reserved task on
 * the final balances, and finish. Each step shows the exact pure `resolveRollover` the transaction
 * then runs, recomputed as the ticks change, so what the admin checks is what gets written. Only
 * the first step asks for anything. Every approved player is settled: an unticked player who had a
 * task counts as failed. The round is locked while the dialog holding this is open; finishing
 * advances it and reopens it.
 */
export function EvaluationWizard({
  turnus,
  players,
  tasks,
  rewards,
  onEvaluated,
}: {
  turnus: Turnus;
  players: readonly Player[];
  tasks: readonly Task[];
  rewards: readonly Reward[];
  onEvaluated: () => void;
}) {
  const { t, locale } = useTranslation();
  const [step, setStep] = useState(0);
  const [reservations, setReservations] = useState<Subscription<readonly Reservation[]>>({
    status: 'loading',
  });
  const [bids, setBids] = useState<Subscription<readonly RewardBid[]>>({ status: 'loading' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => subscribeAllReservations(db, turnus.id, setReservations), [turnus.id]);
  useEffect(() => subscribeAllBids(db, turnus.id, setBids), [turnus.id]);

  const approved = useMemo(
    () => players.filter((player) => player.status === 'approved').sort(byName((p) => p.name)),
    [players],
  );
  const ticks = useEvaluationTicks(turnus.id, turnus.currentDay, approved);

  const input = useMemo((): RolloverInput | null => {
    if (reservations.status !== 'ready' || bids.status !== 'ready') return null;
    return {
      turnus: toTurnusSettings(turnus),
      players: approved,
      tasks,
      reservations: reservations.data,
      rewards,
      rewardBids: bids.data,
      completedPlayerIds: ticks.completed,
    };
  }, [turnus, approved, tasks, reservations, rewards, bids, ticks.completed]);
  const outcome = useMemo(() => (input !== null ? safeResolve(input) : null), [input]);
  const loadFailed = reservations.status === 'error' || bids.status === 'error';

  const settlements = outcome?.preview.settlements ?? [];
  const deltas = new Map(settlements.map((settlement) => [settlement.playerId, settlement.delta]));
  const count = (kind: PreviewSettlement['outcome']): number =>
    settlements.filter((settlement) => settlement.outcome === kind).length;
  const names = new Map(approved.map((player) => [player.id, player.name]));

  const goTo = (next: number): void => {
    // A new step starts at its top, not wherever the previous one was scrolled to.
    topRef.current?.scrollIntoView({ block: 'start' });
    setError(null);
    setStep(next);
  };

  const finish = async (): Promise<void> => {
    if (busy || input === null) return;
    setBusy(true);
    setError(null);
    try {
      const result = await runRollover(db, turnus.id, input);
      if (!result.ok) {
        setError(t(result.error.code === 'REQUIRES_ONLINE' ? 'entry.offline' : 'eval.failed'));
        return;
      }
      ticks.clear();
      // The round advanced and reopened; closing the dialog unlocks it once more, harmlessly.
      onEvaluated();
    } catch (failure) {
      console.error('Round evaluation failed:', failure);
      setError(t('eval.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div ref={topRef} className="flex scroll-mt-5 flex-col gap-3">
        <h2 className="text-lg font-semibold text-content">
          {t('eval.title', { day: turnus.currentDay })}
        </h2>
        <WizardSteps steps={STEPS.map((key) => t(key))} current={step} />
      </div>

      {outcome === null ? (
        loadFailed || input !== null ? (
          <FormError message={t('common.somethingWrong')} />
        ) : (
          <div className="flex justify-center py-6">
            <Spinner />
          </div>
        )
      ) : step === 0 ? (
        <CompletionStep
          players={approved}
          completed={ticks.completed}
          deltas={deltas}
          onChange={ticks.setCompleted}
        />
      ) : step === 1 ? (
        <AuctionStep auctions={outcome.preview.auctions} />
      ) : (
        <ReservationStep
          rows={reservationRows(outcome.results, names, t, locale)}
          day={turnus.currentDay + 1}
        />
      )}

      <FormError message={error} />
      <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
        {step === 0 ? (
          // Stays in place while loading, empty, so the button keeps its spot on the right.
          <p className="min-w-0 text-sm text-content-muted">
            {outcome !== null &&
              t('eval.summary', {
                completed: count('completed'),
                failed: count('failed'),
                noTask: count('no_task'),
              })}
          </p>
        ) : (
          <Button variant="secondary" disabled={busy} onClick={() => goTo(step - 1)}>
            {t('eval.back')}
          </Button>
        )}
        {step < LAST_STEP ? (
          <Button disabled={outcome === null} onClick={() => goTo(step + 1)}>
            {t('eval.next')}
          </Button>
        ) : (
          <Button disabled={busy || outcome === null} onClick={() => void finish()}>
            {t('eval.finish')}
          </Button>
        )}
      </div>
    </div>
  );
}
