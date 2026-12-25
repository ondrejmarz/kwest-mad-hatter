import { useEffect } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { db } from '../../../data/firebase';
import { setDayLock } from '../../../data/transactions/setDayLock';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { SubScreen } from '../../../ui/SubScreen';
import {
  useCatalogRewards,
  useCatalogTasks,
  usePlayers,
  useSession,
  useTurnus,
} from '../../session';

import { EvaluationWizard, LAST_STEP } from './EvaluationWizard';

const PATH = '/board/evaluation';
const BACK = '/board';

/** The step a URL names (`?step=`), the first one for anything else. */
const parseStep = (raw: string | null): number => {
  const step = Number(raw);
  return Number.isInteger(step) && step >= 0 && step <= LAST_STEP ? step : 0;
};

/**
 * "Vyhodnocení kola" (`/board/evaluation`), the organizer's round evaluation as a page (spec 6),
 * laid out like the founding wizard: the steps in a row under the heading, one step at a time, the
 * button at the bottom. Each step is a history entry (`?step=`), so back steps back. Opening the
 * page LOCKS the round and leaving it (any way) reopens it, so the round stays frozen exactly while
 * an organizer is settling it; the board then offers no second evaluation. The ticks are kept on the
 * device, so a page left halfway resumes. Finishing advances the round (which also reopens it) and
 * goes back past every step to the board.
 */
export function EvaluationScreen() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const step = parseStep(params.get('step'));
  const { turnus, role } = useSession();
  const turnusState = useTurnus();
  const playersState = usePlayers();
  const tasksState = useCatalogTasks();
  const rewardsState = useCatalogRewards();

  const turnusId = role === 'admin' ? (turnus?.id ?? null) : null;
  useEffect(() => {
    if (turnusId === null) return;
    void setDayLock(db, turnusId, true);
    return () => {
      void setDayLock(db, turnusId, false);
    };
  }, [turnusId]);

  if (role !== 'admin') return <Navigate to={BACK} replace />;

  const routeState = (location.state as { from?: unknown; depth?: unknown } | null) ?? {};
  const depth = typeof routeState.depth === 'number' ? routeState.depth : 0;
  const onStep = (next: number): void => {
    void navigate(next === 0 ? PATH : `${PATH}?step=${next}`, {
      state: { from: `${location.pathname}${location.search}`, depth: depth + 1 },
    });
  };
  // Done: back past every step to where the evaluation was opened.
  const leave = (): void => {
    if (typeof routeState.from === 'string') void navigate(-(depth + 1));
    else void navigate(BACK, { replace: true });
  };

  const current = turnusState.status === 'ready' ? turnusState.data : null;
  const ready =
    current !== null && tasksState.status === 'ready' && rewardsState.status === 'ready';

  return (
    <SubScreen title={t('eval.title')} backTo={BACK} loading={!ready}>
      {ready && (
        <EvaluationWizard
          turnus={current}
          players={playersState.status === 'ready' ? playersState.data : []}
          tasks={tasksState.data}
          rewards={rewardsState.data}
          step={step}
          onStep={onStep}
          onEvaluated={leave}
        />
      )}
    </SubScreen>
  );
}
