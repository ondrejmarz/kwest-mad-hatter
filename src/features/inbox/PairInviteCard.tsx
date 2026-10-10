import type { ReactNode } from 'react';

import type { ReservationResponse } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Chip } from '../../ui/Chip';

import type { PairInviteKind } from './inviteEntries';

/**
 * One pair invite, the same card for both kinds and both sides (spec 7): an "Invite" chip plus a chip
 * naming the kind, who invites whom to what, the task's description, then the answer on the left and
 * the card's actions on the right. An invite waiting on this player's own answer shows just the
 * buttons. A partner's answer this device has not seen yet gets a dot. On its own in a dialog the
 * card drops its frame, since the dialog is one.
 */
export function PairInviteCard({
  kind,
  text,
  description,
  answer,
  waitingOnYou = false,
  isNew = false,
  framed = true,
  note,
  actions,
  children,
}: {
  kind: PairInviteKind;
  text: string;
  description: string;
  answer: ReservationResponse | undefined;
  waitingOnYou?: boolean;
  isNew?: boolean;
  framed?: boolean;
  /** Why the invite can't be acted on right now, or what ends the pair, under the description. */
  note?: string | null;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const showAnswer = !(waitingOnYou && answer === undefined);
  return (
    <div className={framed ? 'rounded-2xl border border-border bg-surface p-4' : undefined}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          <Chip tone="accent">{t('pair.inviteChip')}</Chip>
          <Chip tone="accent">
            {kind === 'reservation' ? t('pair.reservationChip') : t('pair.todayChip')}
          </Chip>
        </div>
        {isNew && (
          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent">
            <span className="sr-only">{t('inbox.fresh')}</span>
          </span>
        )}
      </div>
      <p className="mt-2 text-sm text-content">{text}</p>
      {description !== '' && <p className="mt-1 text-sm text-content-muted">{description}</p>}
      {note !== undefined && note !== null && (
        <p className="mt-1 text-sm text-content-muted">{note}</p>
      )}
      {(showAnswer || (actions !== null && actions !== undefined)) && (
        <div className="mt-3 flex items-center justify-end gap-2">
          {showAnswer && (
            <span className="mr-auto">
              <AnswerBadge answer={answer} />
            </span>
          )}
          {actions}
        </div>
      )}
      {children}
    </div>
  );
}

/** The animated outcome of an answer: a green check, a red cross, or a muted "waiting". */
function AnswerBadge({ answer }: { answer: ReservationResponse | undefined }) {
  const { t } = useTranslation();
  if (answer === 'accepted') {
    return (
      <span
        key="accepted"
        className="result-pop inline-flex items-center gap-1 text-sm text-success"
      >
        <span aria-hidden>✓</span>
        {t('pair.acceptedResult')}
      </span>
    );
  }
  if (answer === 'declined') {
    return (
      <span
        key="declined"
        className="result-pop inline-flex items-center gap-1 text-sm text-danger"
      >
        <span aria-hidden>✗</span>
        {t('pair.declinedResult')}
      </span>
    );
  }
  return <span className="text-sm text-content-muted">{t('pair.pending')}</span>;
}
