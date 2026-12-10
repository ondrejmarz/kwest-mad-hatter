import { useState } from 'react';

import { db } from '../../../data/firebase';
import { initiatePairPick } from '../../../data/transactions/initiatePairPick';
import { pickTaskNow } from '../../../data/transactions/pickTaskNow';
import type { PlayerId } from '../../../domain/ids';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { ChoicePills } from '../../../ui/ChoicePills';
import type { TaskOptions } from '../taskOptions';

import {
  TaskActionFrame,
  TaskNote,
  type TaskScreenContext,
  TaskWarning,
  useTaskAction,
} from './TaskActionFrame';

function titleKey(options: TaskOptions | null) {
  if (options?.isPair === true) return 'tasks.takePairToday' as const;
  return options?.switching === true ? ('tasks.switchNow' as const) : ('tasks.takeNow' as const);
}

/**
 * Taking a task for the current round (spec 7): a solo task at once, first-come; a pair with the
 * partner picked here, who still has to accept. Switching away from a pair task takes it from the
 * partner too, so the button then takes the warning colour with the note under it.
 */
export function TaskTakeScreen() {
  const { t } = useTranslation();
  return (
    <TaskActionFrame title={(options) => t(titleKey(options))}>
      {(context) => <TakeForm {...context} />}
    </TaskActionFrame>
  );
}

function TakeForm({ task, options, world }: TaskScreenContext) {
  const { t } = useTranslation();
  const { busy, error, fail, run } = useTaskAction();
  const [partnerId, setPartnerId] = useState<PlayerId | null>(null);
  const turnusId = world.turnus?.id ?? '';

  if (options.locked) return <TaskNote>{t('tasks.dayLocked')}</TaskNote>;
  if (!options.canTake) {
    return (
      <TaskNote>
        {t(
          options.switchBlocked
            ? 'tasks.switchDisabled'
            : (options.takeBlock ?? 'common.somethingWrong'),
        )}
      </TaskNote>
    );
  }

  const take = (): void => {
    if (!options.isPair) {
      run(() => pickTaskNow(db, turnusId, world.myPlayer.id, task.id));
      return;
    }
    if (partnerId === null) {
      fail(t('tasks.choosePartner'));
      return;
    }
    run(() => initiatePairPick(db, turnusId, world.myPlayer.id, task.id, partnerId));
  };

  return (
    <>
      {options.isPair && (
        <ChoicePills
          label={t('tasks.choosePartner')}
          options={options.partnerCandidates.map((player) => ({
            id: player.id,
            label: player.name,
          }))}
          selected={partnerId !== null ? [partnerId] : []}
          max={1}
          onChange={(selected) => setPartnerId(selected[0] ?? null)}
        />
      )}
      <Button
        variant={options.leftPartnerName !== null ? 'warning' : 'primary'}
        disabled={busy || (options.isPair && partnerId === null)}
        onClick={take}
      >
        {t(titleKey(options))}
      </Button>
      {options.leftPartnerName !== null && (
        <TaskWarning>{t('tasks.switchLeavesPair', { name: options.leftPartnerName })}</TaskWarning>
      )}
      {error}
    </>
  );
}
