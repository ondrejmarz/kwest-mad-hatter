import { type FormEvent, type ReactNode } from 'react';

import type { PlayerId } from '../../../domain/ids';
import type { LocalizedText, Player } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { Button } from '../../../ui/Button';
import { ChoicePills } from '../../../ui/ChoicePills';

/**
 * The reserve part of the task dialog (spec 7): a pair picks its one partner from the players listed
 * as pills, then either reserves for the next round or, when pairs are open in the current round,
 * invites the partner to take it right away. Solo and group tasks reserve with no partner. Replacing
 * an existing reservation says so up front. When a button costs a partner their pair, it takes the
 * warning colour and the note that says so sits right under it.
 */
export function TaskReserveForm({
  isPair,
  partnerCandidates,
  partnerId,
  onPartnerChange,
  canReserve,
  canPairToday,
  replaces,
  pairCancelNote,
  leavesPairNote,
  busy,
  onReserve,
  onTakePairToday,
}: {
  isPair: boolean;
  /** Who can be invited, never someone who has already had this task. */
  partnerCandidates: readonly Player[];
  partnerId: PlayerId | null;
  onPartnerChange: (partnerId: PlayerId | null) => void;
  /** The task can be reserved for the next round. */
  canReserve: boolean;
  /** A pair can be taken in the current round (the partner still has to accept). */
  canPairToday: boolean;
  /** The reservation this one would replace, if any. */
  replaces: LocalizedText | null;
  pairCancelNote: ReactNode;
  leavesPairNote: ReactNode;
  busy: boolean;
  onReserve: () => void;
  onTakePairToday: () => void;
}) {
  const { t, locale } = useTranslation();
  const hasPartners = partnerCandidates.length > 0;
  const partnerMissing = isPair && partnerId === null;
  // Only a replaced reservation can cancel a pair; the dialog passes the note whenever it would.
  const reserveCancelsPair = replaces !== null && pairCancelNote !== null;

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    onReserve();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      {replaces !== null && canReserve && (
        <p className="text-sm text-content-muted">
          {t('tasks.replaceHint', { name: localize(replaces, locale) })}
        </p>
      )}
      {isPair &&
        (!hasPartners ? (
          <p className="text-sm text-content-muted">{t('tasks.noPartners')}</p>
        ) : (
          <ChoicePills
            label={t('tasks.choosePartner')}
            options={partnerCandidates.map((player) => ({ id: player.id, label: player.name }))}
            selected={partnerId !== null ? [partnerId] : []}
            max={1}
            onChange={(selected) => onPartnerChange(selected[0] ?? null)}
          />
        ))}
      {canPairToday && hasPartners && (
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant={leavesPairNote !== null ? 'warning' : 'primary'}
            disabled={busy || partnerMissing}
            onClick={onTakePairToday}
          >
            {t('tasks.takePairToday')}
          </Button>
          {leavesPairNote}
        </div>
      )}
      {canReserve && (
        <div className="flex flex-col gap-2">
          <Button
            type="submit"
            variant={reserveCancelsPair ? 'warning' : 'primary'}
            disabled={busy || partnerMissing || (isPair && !hasPartners)}
          >
            {t('tasks.reserve')}
          </Button>
          {reserveCancelsPair && pairCancelNote}
        </div>
      )}
    </form>
  );
}
