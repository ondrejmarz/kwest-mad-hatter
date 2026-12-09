import type { PollDoc } from '../../data/schemas/poll';
import { Dialog } from '../../ui/Dialog';

import { PollCard } from './PollCard';

/** One poll on its own, as the inbox opens it, its results unfolded once they show. */
export function PollDialog({ poll, onClose }: { poll: PollDoc; onClose: () => void }) {
  return (
    <Dialog open onClose={onClose} ariaLabel={poll.title}>
      <PollCard poll={poll} startExpanded />
    </Dialog>
  );
}
