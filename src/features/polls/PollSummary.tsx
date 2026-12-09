import { useState } from 'react';

import type { PollDoc } from '../../data/schemas/poll';
import { isPollOpen, resultsVisible } from '../../domain/poll';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { CardLayout } from '../../ui/CardLayout';
import { Chip } from '../../ui/Chip';
import { EditButton } from '../../ui/EditButton';
import { useMyPlayer, useSession } from '../session';

import { PollEditorDialog } from './PollEditorDialog';
import { usePolls } from './PollsProvider';
import { formatPollDate } from './pollText';
import { useBallots } from './useBallots';

/**
 * A running poll in the board's row: the question, its kind and deadline, and where the player
 * stands (their vote, or that it is still missing). Long text is cut, so the polls side by side stay
 * one height and the row swipes evenly. Voting, the results and changing the vote are in its detail,
 * the same dialog a reminder opens.
 */
export function PollSummary({ poll }: { poll: PollDoc }) {
  const { t, locale } = useTranslation();
  const { role } = useSession();
  const { now, myBallots, openPoll } = usePolls();
  const myPlayer = useMyPlayer();
  const [editing, setEditing] = useState(false);

  const open = isPollOpen(poll, now);
  const myBallotId = myBallots.get(poll.id) ?? null;
  const voted = myBallotId !== null;
  const isAdmin = role === 'admin';
  const canVote = open && myPlayer?.status === 'approved';
  // The own ballot is read only to name the player's choice.
  const ballotsState = useBallots(poll.id, voted && resultsVisible(open, voted, isAdmin));
  const mine =
    ballotsState.status === 'ready'
      ? (ballotsState.data.find((ballot) => ballot.id === myBallotId)?.choices ?? [])
      : [];

  const status = voted
    ? mine.length > 0
      ? t('polls.yourVote', {
          choices: mine.map((index) => poll.options[index] ?? '?').join(', '),
        })
      : null
    : canVote
      ? t('polls.notVoted')
      : t('polls.needsCharacter');

  return (
    <div className="flex h-full flex-col">
      <CardLayout
        title={poll.title}
        {...(isAdmin ? { topRight: <EditButton onClick={() => setEditing(true)} /> } : {})}
        chips={
          <>
            <Chip tone="accent">
              {t(poll.anonymous ? 'polls.anonymousChip' : 'polls.publicChip')}
            </Chip>
            <Chip>{t(poll.multiple ? 'polls.multipleChip' : 'polls.singleChip')}</Chip>
          </>
        }
        {...(poll.description !== '' ? { description: poll.description } : {})}
      />
      <p className="mt-1 text-xs text-content-muted">
        {poll.deadline !== null
          ? t('polls.until', { date: formatPollDate(poll.deadline, locale) })
          : t('polls.noDeadline')}
      </p>
      <div className="mt-auto flex items-end justify-between gap-3 pt-3">
        <p className="line-clamp-2 min-w-0 text-sm text-content">{status}</p>
        <Button
          variant={canVote && !voted ? 'primary' : 'secondary'}
          className="shrink-0"
          onClick={() => openPoll(poll.id)}
        >
          {t('polls.detail')}
        </Button>
      </div>

      {editing && <PollEditorDialog poll={poll} open={open} onClose={() => setEditing(false)} />}
    </div>
  );
}
