import type { PollDoc } from '../../data/schemas/poll';
import { cx } from '../../lib/cx';

import { PollSummary } from './PollSummary';

/** A poll's card that a tap opens, on the board and among the finished polls. */
export function PollTile({
  poll,
  onOpen,
  className,
}: {
  poll: PollDoc;
  onOpen: (poll: PollDoc) => void;
  className?: string;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(poll)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen(poll);
        }
      }}
      className={cx(
        'tap-target cursor-pointer rounded-card border border-border bg-surface-raised p-4 text-left',
        className,
      )}
    >
      <PollSummary poll={poll} />
    </div>
  );
}
