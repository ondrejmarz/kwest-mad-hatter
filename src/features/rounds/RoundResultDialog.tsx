import { type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

import type { RoundResult } from '../../domain/roundResult';
import { useTranslation } from '../../i18n/LocaleProvider';
import { formatCoins } from '../../i18n/plurals';
import { Button } from '../../ui/Button';
import { CoinAmount } from '../../ui/CoinAmount';
import { Dialog } from '../../ui/Dialog';
import { SectionLabel } from '../../ui/SectionLabel';
import { useMyPlayer } from '../session';

import { describeRoundResult } from './describeRoundResult';
import { OutcomeRow } from './OutcomeRow';

/**
 * The player's account of the round evaluated last (spec 6): their task, what became of their
 * reservation for the round now running, their bids and the punishments landing on them, with the
 * balance before and after. Without a task in the running round it offers a way to take one, and
 * until the player accepts the results, a way to do that.
 */
export function RoundResultDialog({
  result,
  onClose,
  onAccept,
}: {
  result: RoundResult;
  onClose: () => void;
  /** Until the player accepts the results, the dialog offers it, which takes them off the board. */
  onAccept?: () => void;
}) {
  const { t, locale } = useTranslation();
  const navigate = useNavigate();
  const myPlayer = useMyPlayer();
  const view = describeRoundResult(result, t, locale);
  const needsTask = myPlayer !== null && myPlayer.activeTask === null;

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('results.title')}
      action={<CoinAmount amount={result.coinsAfter - result.coinsBefore} signed />}
    >
      <p className="-mt-2 text-sm text-content-muted">
        {t('results.balance', {
          after: formatCoins(locale, result.coinsAfter),
          before: formatCoins(locale, result.coinsBefore),
        })}
      </p>

      <ResultSection label={t('results.taskSection')}>
        <OutcomeRow item={view.task} />
      </ResultSection>

      <ResultSection label={t('results.reservationSection')}>
        <OutcomeRow item={view.reservation} />
        {view.lapsedInvites.map((line) => (
          <p key={line} className="pb-2 text-sm text-content-muted">
            {line}
          </p>
        ))}
        {needsTask && (
          <Button
            variant="secondary"
            className="mt-1 w-full"
            onClick={() => {
              onClose();
              navigate('/tasks');
            }}
          >
            {t('results.pickTask')}
          </Button>
        )}
      </ResultSection>

      {view.bids.length > 0 && (
        <ResultSection label={t('results.auctionSection')}>
          {view.bids.map((item, index) => (
            <OutcomeRow key={index} item={item} />
          ))}
        </ResultSection>
      )}

      <ResultSection label={t('results.punishSection')}>
        {view.punishments.length > 0 ? (
          view.punishments.map((item, index) => <OutcomeRow key={index} item={item} />)
        ) : (
          <p className="py-2 text-sm text-content-muted">{t('results.notTargeted')}</p>
        )}
      </ResultSection>

      {onAccept !== undefined && (
        <Button className="mt-4 w-full" onClick={onAccept}>
          {t('inbox.accept')}
        </Button>
      )}
    </Dialog>
  );
}

function ResultSection({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="mt-3 border-t border-border pt-3">
      <SectionLabel as="h3">{label}</SectionLabel>
      {children}
    </section>
  );
}
