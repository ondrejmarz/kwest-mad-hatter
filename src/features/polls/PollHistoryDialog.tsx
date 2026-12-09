import type { PollDoc } from '../../data/schemas/poll';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Dialog } from '../../ui/Dialog';

import { PollCard } from './PollCard';

/**
 * The polls that are over, the most recently ended first. Each folds its results away
 * until tapped, so the dialog reads only the ballots of what the player opens or voted in.
 */
export function PollHistoryDialog({
  polls,
  onClose,
}: {
  polls: readonly PollDoc[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog open onClose={onClose} title={t('polls.historyTitle')}>
      <div className="flex flex-col gap-3">
        {polls.map((poll) => (
          <div key={poll.id} className="rounded-xl border border-border bg-surface p-4">
            <PollCard poll={poll} />
          </div>
        ))}
      </div>
    </Dialog>
  );
}
