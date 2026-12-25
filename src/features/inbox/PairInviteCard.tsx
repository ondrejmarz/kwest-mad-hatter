import type { ReactNode } from 'react';

import type { ReservationResponse } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Chip } from '../../ui/Chip';

import type { PairInviteKind } from './inviteEntries';

/** Where the card sits: on a screen, inside another card, or alone in a dialog. */
export type InviteFrame = 'card' | 'inner' | 'none';

const FRAMES: Record<InviteFrame, string | undefined> = {
  card: 'rounded-card border border-border bg-surface-raised p-4',
  inner: 'rounded-inner border border-border bg-surface p-3',
  none: undefined,
};

/**
 * One pair invite, the same card for both kinds and both sides (spec 7): an "Invite" chip plus a chip
 * naming the kind, who invites whom to what, the task's description, then the answer on the left and
 * the card's actions on the right. An invite waiting on this player's own answer shows just the
 * buttons. On the board it is a card of its own, inside the profile's player card an inner card,
 * and on its own in a dialog it drops its frame, since the dialog is one.
 */
export function PairInviteCard({
  kind,
  text,
  description,
  answer,
  waitingOnYou = false,
  frame = 'card',
  note,
  actions,
  children,
}: {
  kind: PairInviteKind;
  text: string;
  description: string;
  answer: ReservationResponse | undefined;
  waitingOnYou?: boolean;
  frame?: InviteFrame;
  /** Why the invite can't be acted on right now, or what ends the pair, under the description. */
  note?: string | null;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const showAnswer = !(waitingOnYou && answer === undefined);
  return (
    <div className={FRAMES[frame]}>
      <div className="flex flex-wrap items-center gap-1">
        <Chip tone="accent">{t('pair.inviteChip')}</Chip>
        <Chip tone="accent">
          {kind === 'reservation' ? t('pair.reservationChip') : t('pair.todayChip')}
        </Chip>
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
