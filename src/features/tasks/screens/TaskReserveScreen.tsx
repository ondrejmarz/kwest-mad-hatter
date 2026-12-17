import { useState } from 'react';

import { db } from '../../../data/firebase';
import { reserveTask } from '../../../data/transactions/reserveTask';
import type { PlayerId } from '../../../domain/ids';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { Button } from '../../../ui/Button';
import { ChoicePills } from '../../../ui/ChoicePills';

import {
  TaskActionFrame,
  TaskNote,
  type TaskScreenContext,
  TaskWarning,
  useTaskAction,
} from './TaskActionFrame';

/**
 * Reserving a task for the next round (spec 7). Solo and group tasks are reserved individually, a
 * group pooled with the other reservers at evaluation; a pair picks its one partner here, who still
 * has to accept. Replacing another reservation says so up front, and replacing a pair cancels it
 * for the partner too.
 */
export function TaskReserveScreen() {
  const { t } = useTranslation();
  return (
    <TaskActionFrame title={() => t('tasks.reserve')}>
      {(context) => <ReserveForm {...context} />}
    </TaskActionFrame>
  );
}

function ReserveForm({ task, options, world }: TaskScreenContext) {
  const { t, locale } = useTranslation();
  const { busy, error, fail, run } = useTaskAction();
  const [partnerId, setPartnerId] = useState<PlayerId | null>(null);
  const turnusId = world.turnus?.id ?? '';
  const noPartners = options.isPair && options.partnerCandidates.length === 0;
  // Only a replaced reservation can cancel a pair.
  const replaces = options.current !== null ? options.current.taskName : null;
  const cancelsPair = replaces !== null && options.cancelsPair;

  if (options.locked) return <TaskNote>{t('tasks.dayLocked')}</TaskNote>;
  if (!options.canReserve) {
    return (
      <TaskNote>
        {t(options.reservedHere ? 'tasks.reserved' : (options.reason ?? 'tasks.reasonInactive'))}
      </TaskNote>
    );
  }

  const reserve = (): void => {
    if (options.isPair && partnerId === null) {
      fail(t('tasks.choosePartner'));
      return;
    }
    const invitees = options.isPair && partnerId !== null ? [partnerId] : [];
    // Reserving while committed to someone else's pair cancels that pair for both, in the same
    // transaction, so the player never holds two reservations at once.
    const leave = world.acceptedInvite !== null ? [world.acceptedInvite.playerId] : [];
    run(() => reserveTask(db, turnusId, world.myPlayer.id, task.id, invitees, leave));
  };

  return (
    <>
      {replaces !== null && (
        <TaskNote>{t('tasks.replaceHint', { name: localize(replaces, locale) })}</TaskNote>
      )}
      {options.isPair &&
        (noPartners ? (
          <TaskNote>{t('tasks.noPartners')}</TaskNote>
        ) : (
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
        ))}
      <Button
        variant={cancelsPair ? 'warning' : 'primary'}
        disabled={busy || noPartners || (options.isPair && partnerId === null)}
        onClick={reserve}
      >
        {t('tasks.reserve')}
      </Button>
      {cancelsPair && <TaskWarning>{t('tasks.pairCancelsBoth')}</TaskWarning>}
      {error}
    </>
  );
}
