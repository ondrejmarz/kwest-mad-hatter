import { useMemo, useState } from 'react';

import type { PollDoc } from '../../data/schemas/poll';
import type { PlayerId } from '../../domain/ids';
import { isPollOpen, resultsVisible } from '../../domain/poll';
import { useTranslation } from '../../i18n/LocaleProvider';
import { useMyPlayer, usePlayers, useSession } from '../session';

import { PollHeader } from './PollHeader';
import { PollResults } from './PollResults';
import { usePolls } from './PollsProvider';
import { useBallots } from './useBallots';
import { VoteForm } from './VoteForm';

/**
 * One poll in full, without a frame of its own, for the poll's detail. Not voted yet, it shows the options to vote; voted, the results with the own
 * choice ticked and a way to change the vote while the poll runs. The results show only once the player
 * voted or the poll is over (admins see them all along); without `startExpanded` they stay folded
 * behind a link.
 */
export function PollCard({
  poll,
  startExpanded = false,
}: {
  poll: PollDoc;
  /** Show the results straight away and for good, as the poll's detail does. */
  startExpanded?: boolean;
}) {
  const { t } = useTranslation();
  const { role } = useSession();
  const { now, myBallots } = usePolls();
  const open = isPollOpen(poll, now);
  const myBallotId = myBallots.get(poll.id) ?? null;
  const myPlayer = useMyPlayer();
  const playersState = usePlayers();
  const isAdmin = role === 'admin';
  const voted = myBallotId !== null;
  const canVote = open && myPlayer?.status === 'approved';

  const [expanded, setExpanded] = useState(startExpanded);
  const [changing, setChanging] = useState(false);

  const visible = resultsVisible(open, voted, isAdmin);
  // The player's own ballot is needed to show their choice, the rest only to show the results.
  const ballotsState = useBallots(poll.id, visible && (voted || expanded));
  const ballots = ballotsState.status === 'ready' ? ballotsState.data : [];
  const mine = ballots.find((ballot) => ballot.id === myBallotId)?.choices ?? [];

  const approved = useMemo(
    () =>
      playersState.status === 'ready'
        ? playersState.data.filter((player) => player.status === 'approved')
        : [],
    [playersState],
  );
  const names = useMemo(
    () => new Map<PlayerId, string>(approved.map((player) => [player.id, player.name])),
    [approved],
  );

  const showForm = canVote && (!voted || changing);
  return (
    <>
      <PollHeader poll={poll} />

      {showForm ? (
        <VoteForm
          key={changing ? 'change' : 'first'}
          poll={poll}
          initial={changing ? mine : []}
          onDone={() => setChanging(false)}
          {...(changing ? { onCancel: () => setChanging(false) } : {})}
        />
      ) : (
        <>
          {/* Shown results tick the own choice, so the line is only for folded ones. */}
          {voted && mine.length > 0 && !(visible && expanded) && (
            <p className="mt-3 text-sm text-content">
              {t('polls.yourVote', {
                choices: mine.map((index) => poll.options[index] ?? '?').join(', '),
              })}
            </p>
          )}
          {open && myPlayer?.status !== 'approved' && (
            <p className="mt-3 text-sm text-content-muted">{t('polls.needsCharacter')}</p>
          )}
          {!visible && <p className="mt-1 text-sm text-content-muted">{t('polls.resultsLater')}</p>}
          {visible && expanded && (
            <PollResults
              poll={poll}
              ballots={ballots}
              mine={mine}
              names={names}
              total={approved.length}
            />
          )}
          {((visible && !startExpanded) || (canVote && voted)) && (
            <div className="mt-3 flex flex-wrap justify-end gap-x-4 gap-y-2">
              {visible && !startExpanded && (
                <button
                  type="button"
                  onClick={() => setExpanded(!expanded)}
                  className="text-sm font-medium text-accent"
                >
                  {t(expanded ? 'polls.hideResults' : 'polls.showResults')}
                </button>
              )}
              {canVote && voted && (
                <button
                  type="button"
                  onClick={() => setChanging(true)}
                  className="text-sm font-medium text-accent"
                >
                  {t('polls.changeVote')}
                </button>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}
