import { useEffect, useState } from 'react';

import { db } from '../../../data/firebase';
import { subscribePendingLibraryProposals } from '../../../data/repositories/proposals';
import type { Subscription } from '../../../data/subscriptions';
import type { LibraryProposal } from '../../../domain/libraryProposal';
import { useSession } from '../../session';

/**
 * The proposals for the library waiting on the app owner (spec 5), from every group, oldest first.
 * Mounted only on the owner's pages, which nobody else reaches.
 */
export function usePendingLibraryProposals(): Subscription<readonly LibraryProposal[]> {
  const { uid } = useSession();
  const [state, setState] = useState<Subscription<readonly LibraryProposal[]>>({
    status: 'loading',
  });
  useEffect(() => {
    if (uid === null) return undefined;
    return subscribePendingLibraryProposals(db, (next) =>
      setState(
        next.status === 'ready'
          ? {
              ...next,
              data: [...next.data].sort(
                (a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id),
              ),
            }
          : next,
      ),
    );
  }, [uid]);
  return state;
}
