import { Navigate, useParams } from 'react-router-dom';

import { useTranslation } from '../../i18n/LocaleProvider';
import { Card } from '../../ui/Card';
import { SubScreen } from '../../ui/SubScreen';

import { PollCard } from './PollCard';
import { usePolls } from './PollsProvider';

/**
 * A poll's detail (`/board/polls/:pollId`), from a tap on the poll or a reminder: voting, the
 * results with the own choice ticked once they show, and a change of vote while the poll runs. A
 * poll that is gone goes back to the board.
 */
export function PollDetailScreen() {
  const { t } = useTranslation();
  const { pollId } = useParams();
  const { polls, loaded } = usePolls();
  const poll = polls.find((candidate) => candidate.id === pollId) ?? null;
  if (loaded && poll === null) return <Navigate to="/board" replace />;
  return (
    <SubScreen title={t('polls.detailTitle')} backTo="/board" loading={poll === null}>
      {poll !== null && (
        <Card>
          <PollCard poll={poll} startExpanded />
        </Card>
      )}
    </SubScreen>
  );
}
