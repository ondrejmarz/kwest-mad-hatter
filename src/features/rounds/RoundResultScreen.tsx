import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

import { useTranslation } from '../../i18n/LocaleProvider';
import { formatCoins } from '../../i18n/plurals';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { CoinAmount } from '../../ui/CoinAmount';
import { InnerCard } from '../../ui/InnerCard';
import { SubScreen } from '../../ui/SubScreen';
import { useGoBack } from '../../ui/useGoBack';
import { useMyPlayer, useTabNavigate } from '../session';
import { focusTaskList } from '../tasks';

import { describeRoundResult } from './describeRoundResult';
import { OutcomeRow } from './OutcomeRow';
import { useRoundResults } from './RoundResultsProvider';

const BACK = '/board';

/**
 * "Výsledky minulého kola" (`/board/results`, spec 6), opened from its notice in "Čeká na tebe":
 * the balance before and after, then the player's task, what became of their reservation for the
 * round now running, their bids and the punishments landing on them, each in an inner card. Without
 * a task in the running round it offers the task list on that round's free tasks, and until the
 * player accepts the results, a way to do that, which takes the notice off the board.
 */
export function RoundResultScreen() {
  const { t, locale } = useTranslation();
  const goBack = useGoBack(BACK);
  const navigate = useTabNavigate();
  const myPlayer = useMyPlayer();
  const { result, loading, accepted, accept } = useRoundResults();

  if (!loading && result === null) return <Navigate to={BACK} replace />;
  const view = result !== null ? describeRoundResult(result, t, locale) : null;
  const needsTask = myPlayer !== null && myPlayer.activeTask === null;

  return (
    <SubScreen title={t('results.title')} backTo={BACK} loading={result === null}>
      {result !== null && view !== null && (
        <>
          <Card>
            <div className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm text-content-muted">
                  {t('results.balance', {
                    after: formatCoins(locale, result.coinsAfter),
                    before: formatCoins(locale, result.coinsBefore),
                  })}
                </p>
                <CoinAmount
                  amount={result.coinsAfter - result.coinsBefore}
                  signed
                  className="shrink-0 whitespace-nowrap"
                />
              </div>

              <InnerCard title={t('results.taskSection')}>
                <Rows>
                  <OutcomeRow item={view.task} />
                </Rows>
              </InnerCard>

              <InnerCard title={t('results.reservationSection')}>
                <Rows>
                  <OutcomeRow item={view.reservation} />
                </Rows>
                {view.lapsedInvites.map((line) => (
                  <p key={line} className="mt-1 text-sm text-content-muted">
                    {line}
                  </p>
                ))}
                {needsTask && (
                  <Button
                    variant="secondary"
                    className="mt-3 w-full"
                    onClick={() => {
                      // The list opens on the tasks free in the round now running.
                      focusTaskList('currentRound');
                      void navigate('/tasks');
                    }}
                  >
                    {t('results.pickTask')}
                  </Button>
                )}
              </InnerCard>

              {view.bids.length > 0 && (
                <InnerCard title={t('results.auctionSection')}>
                  <Rows>
                    {view.bids.map((item, index) => (
                      <OutcomeRow key={index} item={item} />
                    ))}
                  </Rows>
                </InnerCard>
              )}

              <InnerCard title={t('results.punishSection')}>
                {view.punishments.length > 0 ? (
                  <Rows>
                    {view.punishments.map((item, index) => (
                      <OutcomeRow key={index} item={item} />
                    ))}
                  </Rows>
                ) : (
                  <p className="mt-1 text-sm text-content-muted">{t('results.notTargeted')}</p>
                )}
              </InnerCard>
            </div>
          </Card>
          {!accepted && (
            <Button
              onClick={() => {
                accept();
                goBack();
              }}
            >
              {t('inbox.accept')}
            </Button>
          )}
        </>
      )}
    </SubScreen>
  );
}

/** The lines of one inner card, a divider between them and no padding left over at its edges. */
function Rows({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-border [&>*:first-child]:pt-1 [&>*:last-child]:pb-0">
      {children}
    </div>
  );
}
