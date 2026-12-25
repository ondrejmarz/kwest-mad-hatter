import { Suspense } from 'react';

import { useTranslation } from '../../i18n/LocaleProvider';
import { lazyWithRetry } from '../../platform/lazyWithRetry';
import { Chip } from '../../ui/Chip';
import { InnerCardTitle } from '../../ui/InnerCard';
import { Section } from '../../ui/Section';
import { useSession, useTurnus, useTabNavigate } from '../session';
import { focusTaskList, type TaskListFocus } from '../tasks';

import { useCategoryLabel } from './useCategoryLabel';

// The organizer's buttons come from the admin chunk, so only admin devices load it.
const RoundAdminActions = lazyWithRetry(async () => (await import('../admin')).RoundAdminActions);

/**
 * "Současné kolo" on the board: what the organizer has opened for the running round and for the
 * next one, two tiles one above the other, each leading to the task list for that round. An
 * organizer also gets the round's own actions here: the categories and the evaluation.
 */
export function CurrentRoundSection() {
  const { t } = useTranslation();
  const { role } = useSession();
  const navigate = useTabNavigate();
  const turnusState = useTurnus();
  const labelOf = useCategoryLabel();
  const current = turnusState.status === 'ready' ? turnusState.data : null;
  if (current === null) return null;

  const tile = (focus: TaskListFocus, label: string, keys: readonly string[]) => (
    <button
      type="button"
      onClick={() => {
        focusTaskList(focus);
        void navigate('/tasks');
      }}
      className="flex flex-col items-start gap-2 rounded-inner border border-border bg-surface p-3 text-left"
    >
      <InnerCardTitle as="span">{label}</InnerCardTitle>
      {keys.length > 0 ? (
        <span className="flex flex-wrap gap-1">
          {keys.map((key) => (
            <Chip key={key} tone="accent">
              {labelOf(key)}
            </Chip>
          ))}
        </span>
      ) : (
        <span className="text-sm text-content-muted">{t('board.nothingOpen')}</span>
      )}
    </button>
  );

  return (
    <Section title={t('board.currentRound')}>
      <div className="rounded-card border border-border bg-surface-raised p-4">
        <div className="flex flex-col gap-2">
          {tile('currentRound', t('board.runningRound'), current.currentDayCategories)}
          {tile('nextRound', t('board.nextRound'), current.nextDayCategories)}
        </div>
        {role === 'admin' && (
          <Suspense fallback={null}>
            <RoundAdminActions />
          </Suspense>
        )}
      </div>
    </Section>
  );
}
