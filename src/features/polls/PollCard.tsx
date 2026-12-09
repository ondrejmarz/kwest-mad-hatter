import { useMemo, useState } from 'react';

import type { PollDoc } from '../../data/schemas/poll';
import type { PlayerId } from '../../domain/ids';
import { isPollOpen, pollEndedAt, resultsVisible } from '../../domain/poll';
import { useTranslation } from '../../i18n/LocaleProvider';
import { CardLayout } from '../../ui/CardLayout';
import { Chip } from '../../ui/Chip';
import { EditButton } from '../../ui/EditButton';
import { useMyPlayer, usePlayers, useSession } from '../session';

import { PollEditorDialog } from './PollEditorDialog';
import { PollResults } from './PollResults';
import { usePolls } from './PollsProvider';
import { formatPollDate } from './pollText';
import { useBallots } from './useBallots';
import { VoteForm } from './VoteForm';

/**
 * One poll in full, without a frame of its own, for the poll's detail dialog and the list of
 * finished polls. Not voted yet, it shows the options to vote; voted, the results with the own
 * choice ticked and a way to change the vote while the poll runs. The results show only once the player
 * voted or the poll is over (admins see them all along). In the list of finished polls they stay
 * folded behind a link, so the list stays short.
 */
export function PollCard({
  poll,
  startExpanded = false,
}: {
  poll: PollDoc;
  /** Show the results straight away and for good, as the poll's detail does. */
  startExpanded?: boolean;
}) {
  const { t, locale } = useTranslation();
  const { role } = useSession();
  const { now, myBallots } = usePolls();
  const open = isPollOpen(poll, now);
  const endedAt = pollEndedAt(poll, now);
  const myBallotId = myBallots.get(poll.id) ?? null;
  const myPlayer = useMyPlayer();
  const playersState = usePlayers();
  const isAdmin = role === 'admin';
  const voted = myBallotId !== null;
  const canVote = open && myPlayer?.status === 'approved';

  const [expanded, setExpanded] = useState(startExpanded);
  const [changing, setChanging] = useState(false);
  const [editing, setEditing] = useState(false);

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
  const dateLine =
    endedAt !== null
      ? t('polls.endedOn', { date: formatPollDate(endedAt, locale) })
      : poll.deadline !== null
        ? t('polls.until', { date: formatPollDate(poll.deadline, locale) })
        : t('polls.noDeadline');

  return (
    <>
      <CardLayout
        title={poll.title}
        {...(isAdmin ? { topRight: <EditButton onClick={() => setEditing(true)} /> } : {})}
        chips={
          <>
            {!open && <Chip>{t('polls.closedChip')}</Chip>}
            <Chip tone="accent">
              {t(poll.anonymous ? 'polls.anonymousChip' : 'polls.publicChip')}
            </Chip>
            <Chip>{t(poll.multiple ? 'polls.multipleChip' : 'polls.singleChip')}</Chip>
          </>
        }
        {...(poll.description !== '' ? { description: poll.description } : {})}
        clampDescription={false}
      />
      <p className="mt-1 text-xs text-content-muted">{dateLine}</p>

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

      {editing && <PollEditorDialog poll={poll} open={open} onClose={() => setEditing(false)} />}
    </>
  );
}
