import { useState, type ReactNode } from 'react';

import { db } from '../../data/firebase';
import { toTurnusSettings } from '../../data/schemas/turnus';
import { acceptPairPick } from '../../data/transactions/acceptPairPick';
import { cancelPairPick } from '../../data/transactions/cancelPairPick';
import { cancelReservation } from '../../data/transactions/cancelReservation';
import { declinePairPick } from '../../data/transactions/declinePairPick';
import { leavePairTask } from '../../data/transactions/leavePairTask';
import { respondToInvite } from '../../data/transactions/respondToInvite';
import { canJoinPairPick } from '../../domain/eligibility';
import type { DomainError } from '../../domain/errors';
import type { PlayerId } from '../../domain/ids';
import { leavePairTask as checkLeave } from '../../domain/pickTask';
import type { Player } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { localize } from '../../i18n/localize';
import type { Result } from '../../lib/result';
import { Button } from '../../ui/Button';
import { FormError } from '../../ui/FormError';
import { useCatalogTasks, useMyPlayer, usePlayers, useSession, useTurnus } from '../session';
import { taskErrorKey } from '../tasks';

import type { InviteEntry } from './inviteEntries';
import { type InviteFrame, PairInviteCard } from './PairInviteCard';

/**
 * A pair invite with what can be done about it (spec 7), on the board while it waits on the player
 * and in the profile's player card while it lasts. The invited player accepts or
 * declines; a pair, sent or accepted, can be cancelled for both, a pick for the current round by its
 * sender until the partner answers, and then by either member, who both lose the task. While the
 * round is locked, every action waits for it to reopen; with task switching off, so does calling off
 * the current round's pair.
 */
export function InviteCard({
  entry,
  frame = 'card',
  leaveInviterIds,
  onHide,
}: {
  entry: InviteEntry;
  frame?: InviteFrame;
  /** Who sent the reservation invites this player accepted: accepting this one cancels those pairs. */
  leaveInviterIds: readonly PlayerId[];
  /** In "Čeká na tebe", an answer the player has read can be hidden there. */
  onHide?: () => void;
}) {
  const { t, locale } = useTranslation();
  const { turnus } = useSession();
  const myPlayer = useMyPlayer();
  const turnusState = useTurnus();
  const playersState = usePlayers();
  const tasksState = useCatalogTasks();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const current = turnusState.status === 'ready' ? turnusState.data : null;
  if (turnus === null || myPlayer === null || current === null) return null;

  const players = playersState.status === 'ready' ? playersState.data : [];
  const playerOf = (id: PlayerId): Player | undefined => players.find((p) => p.id === id);
  const task =
    tasksState.status === 'ready'
      ? tasksState.data.find((candidate) => candidate.id === entry.taskId)
      : undefined;
  const taskName = entry.taskName !== null ? localize(entry.taskName, locale) : '';
  const text =
    entry.role === 'sent'
      ? t('pair.youInvited', { names: playerOf(entry.inviteeId)?.name ?? '?', task: taskName })
      : t('pair.invitedBy', { name: playerOf(entry.initiatorId)?.name ?? '?', task: taskName });

  const act = async (action: () => Promise<Result<void, DomainError>>): Promise<void> => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      if (!result.ok) setError(t(taskErrorKey(result.error)));
    } catch {
      setError(t('common.somethingWrong'));
    }
    setBusy(false);
  };
  const run = (action: () => Promise<Result<void, DomainError>>) => () => void act(action);
  const choice = (onDecline: () => void, onAccept: () => void, acceptBlocked = false) => (
    <div className="flex gap-2">
      <Button variant="secondary" disabled={busy} onClick={onDecline}>
        {t('pair.decline')}
      </Button>
      <Button disabled={busy || acceptBlocked} onClick={onAccept}>
        {t('pair.accept')}
      </Button>
    </div>
  );
  const cancel = (label: string, onClick: () => void) => (
    <Button variant="danger" disabled={busy} onClick={onClick}>
      {label}
    </Button>
  );

  const waiting = entry.role === 'received' && entry.answer === undefined;
  let actions: ReactNode = null;
  let note: string | null = null;
  if (entry.kind === 'reservation') {
    const respond = (accept: boolean) =>
      run(() =>
        respondToInvite(
          db,
          turnus.id,
          entry.initiatorId,
          myPlayer.id,
          accept,
          accept ? leaveInviterIds : [],
        ),
      );
    const drop = run(() => cancelReservation(db, turnus.id, entry.initiatorId, myPlayer.id));
    if (waiting) actions = choice(respond(false), respond(true));
    // A pair the partner turned down is just the sender's own reservation left to cancel.
    else if (entry.answer === 'declined') actions = cancel(t('tasks.cancelReservation'), drop);
    else actions = cancel(t('pair.cancelInvite'), drop);
  } else if (waiting) {
    const initiator = playerOf(entry.initiatorId);
    const check = canJoinPairPick(
      initiator !== undefined ? [initiator, myPlayer] : [myPlayer],
      toTurnusSettings(current),
    );
    note = check.ok ? null : t(taskErrorKey(check.error));
    actions = choice(
      run(() => declinePairPick(db, turnus.id, entry.taskId, entry.day)),
      run(() => acceptPairPick(db, turnus.id, entry.taskId, myPlayer.id)),
      !check.ok,
    );
  } else if (entry.answer === undefined) {
    actions = cancel(
      t('pair.cancelInvite'),
      run(() => cancelPairPick(db, turnus.id, entry.taskId, entry.day, myPlayer.id)),
    );
  } else if (entry.answer === 'accepted' && myPlayer.activeTask?.taskId === entry.taskId) {
    const partnerId = entry.role === 'sent' ? entry.inviteeId : entry.initiatorId;
    const check = checkLeave(myPlayer, playerOf(partnerId) ?? null, toTurnusSettings(current));
    if (check.ok) {
      actions = cancel(
        t('pair.cancelInvite'),
        run(() => leavePairTask(db, turnus.id, myPlayer.id)),
      );
    } else if (check.error.code !== 'NOT_IN_PAIR') {
      note = t(taskErrorKey(check.error));
    }
  }
  // A locked round freezes answering and cancelling alike (spec 6); the card says so instead.
  if (current.dayLocked && actions !== null) {
    actions = null;
    note = t('tasks.dayLocked');
  }
  if (onHide !== undefined && entry.answer !== undefined) {
    actions = (
      <>
        {actions}
        <Button variant="secondary" onClick={onHide}>
          {t('inbox.hide')}
        </Button>
      </>
    );
  }

  return (
    <PairInviteCard
      kind={entry.kind}
      text={text}
      description={task !== undefined ? localize(task.description, locale) : ''}
      answer={entry.answer}
      waitingOnYou={waiting}
      frame={frame}
      note={note}
      actions={actions}
    >
      <FormError message={error} className="mt-2" />
    </PairInviteCard>
  );
}
