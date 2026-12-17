import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { CoinAmount } from '../../ui/CoinAmount';
import { Section } from '../../ui/Section';
import { summarizeRoundResult, useRoundResults } from '../rounds';

import { useInbox } from './InboxProvider';
import { InviteCard } from './InviteCard';
import { ReminderCard } from './ReminderCard';

/**
 * "Čeká na tebe" at the top of the board (spec 7): the last round's results until the player
 * accepts them, the pair invites waiting on their answer, then the reminders. Each goes once the
 * player has dealt with it or hidden it; with nothing left the section is gone.
 */
export function WaitingSection() {
  const { t } = useTranslation();
  const { waiting, reminders, leaveInviterIds, hide, follow } = useInbox();
  const results = useRoundResults();
  const result = results.accepted ? null : results.result;

  if (result === null && waiting.length === 0 && reminders.length === 0) return null;

  return (
    <Section title={t('inbox.waiting')}>
      {result !== null && (
        <div className="rounded-card border border-border bg-surface-raised p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-content">{t('results.title')}</p>
            <CoinAmount amount={result.coinsAfter - result.coinsBefore} signed />
          </div>
          <p className="mt-1 text-sm text-content-muted">{summarizeRoundResult(result, t)}</p>
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="secondary" onClick={results.open}>
              {t('inbox.show')}
            </Button>
            <Button onClick={results.accept}>{t('inbox.accept')}</Button>
          </div>
        </div>
      )}
      {waiting.map((entry) => (
        <InviteCard key={entry.key} entry={entry} leaveInviterIds={leaveInviterIds} />
      ))}
      {reminders.map((reminder) => (
        <ReminderCard
          key={reminder.key}
          item={reminder}
          onAct={() => follow(reminder)}
          onHide={() => hide(reminder)}
        />
      ))}
    </Section>
  );
}
