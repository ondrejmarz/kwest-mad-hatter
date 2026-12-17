import type { PollDoc } from '../../data/schemas/poll';
import { pollEndedAt } from '../../domain/poll';
import { useTranslation } from '../../i18n/LocaleProvider';
import { CardLayout } from '../../ui/CardLayout';
import { Chip } from '../../ui/Chip';

import { usePolls } from './PollsProvider';
import { formatPollDate } from './pollText';

/**
 * The head of a poll, the same on the board's card, its actions and its detail: the question, its
 * kind as chips, the description and when the vote ends or ended. `clamp` cuts long text, so the
 * board's cards side by side stay one height.
 */
export function PollHeader({ poll, clamp = false }: { poll: PollDoc; clamp?: boolean }) {
  const { t, locale } = useTranslation();
  const { now } = usePolls();
  const endedAt = pollEndedAt(poll, now);
  return (
    <>
      <CardLayout
        title={poll.title}
        chips={
          <>
            {endedAt !== null && <Chip>{t('polls.closedChip')}</Chip>}
            <Chip tone="accent">
              {t(poll.anonymous ? 'polls.anonymousChip' : 'polls.publicChip')}
            </Chip>
            <Chip>{t(poll.multiple ? 'polls.multipleChip' : 'polls.singleChip')}</Chip>
          </>
        }
        {...(poll.description !== '' ? { description: poll.description } : {})}
        clampDescription={clamp}
      />
      <p className="mt-1 text-xs text-content-muted">
        {endedAt !== null
          ? t('polls.endedOn', { date: formatPollDate(endedAt, locale) })
          : poll.deadline !== null
            ? t('polls.until', { date: formatPollDate(poll.deadline, locale) })
            : t('polls.noDeadline')}
      </p>
    </>
  );
}
