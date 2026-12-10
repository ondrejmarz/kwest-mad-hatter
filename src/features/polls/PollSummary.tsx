import type { PollDoc } from '../../data/schemas/poll';
import { isPollOpen, resultsVisible } from '../../domain/poll';
import { useTranslation } from '../../i18n/LocaleProvider';
import { useMyPlayer, useSession } from '../session';

import { PollHeader } from './PollHeader';
import { usePolls } from './PollsProvider';
import { useBallots } from './useBallots';

/**
 * A poll on the board or among the finished ones: its head and where the player stands (their vote,
 * or that it is still missing). Long text is cut, so the running polls side by side stay one height
 * and the row swipes evenly. Voting, the results and changing the vote are in its detail.
 */
export function PollSummary({ poll }: { poll: PollDoc }) {
  const { t } = useTranslation();
  const { role } = useSession();
  const { now, myBallots } = usePolls();
  const myPlayer = useMyPlayer();

  const open = isPollOpen(poll, now);
  const myBallotId = myBallots.get(poll.id) ?? null;
  const voted = myBallotId !== null;
  const canVote = open && myPlayer?.status === 'approved';
  // The own ballot is read only to name the player's choice.
  const ballotsState = useBallots(poll.id, voted && resultsVisible(open, voted, role === 'admin'));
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
      : open
        ? t('polls.needsCharacter')
        : null;

  return (
    <div className="flex h-full flex-col">
      <PollHeader poll={poll} clamp />
      {status !== null && (
        <p className="mt-auto line-clamp-2 pt-3 text-sm text-content">{status}</p>
      )}
    </div>
  );
}
