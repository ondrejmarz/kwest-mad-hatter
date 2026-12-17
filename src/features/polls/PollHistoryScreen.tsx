import { useState } from 'react';
import { Navigate } from 'react-router-dom';

import type { PollDoc } from '../../data/schemas/poll';
import { sortPolls } from '../../domain/poll';
import { useTranslation } from '../../i18n/LocaleProvider';
import { SubScreen } from '../../ui/SubScreen';

import { PollActionsSheet } from './PollActionsSheet';
import { usePolls } from './PollsProvider';
import { PollTile } from './PollTile';

/**
 * "Starší ankety" (`/board/polls/history`): the polls that are over, the most recently ended first,
 * each opening like a running one. With none left it goes back to the board.
 */
export function PollHistoryScreen() {
  const { t } = useTranslation();
  const { polls, loaded, now } = usePolls();
  const { closed } = sortPolls(polls, now);
  const [actingId, setActingId] = useState<string | null>(null);
  const acting = closed.find((poll) => poll.id === actingId) ?? null;
  if (loaded && closed.length === 0) return <Navigate to="/board" replace />;
  return (
    <SubScreen title={t('polls.historyTitle')} backTo="/board" loading={!loaded}>
      <div className="flex flex-col gap-3">
        {closed.map((poll) => (
          <PollTile
            key={poll.id}
            poll={poll}
            onOpen={(opened: PollDoc) => setActingId(opened.id)}
          />
        ))}
      </div>
      {acting !== null && <PollActionsSheet poll={acting} onClose={() => setActingId(null)} />}
    </SubScreen>
  );
}
