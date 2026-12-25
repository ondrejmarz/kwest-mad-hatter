import { useEffect, useState } from 'react';

import { db } from '../../data/firebase';
import { subscribeGroupLibraryProposals } from '../../data/repositories/proposals';
import type { LibraryProposal } from '../../domain/libraryProposal';
import { useSession } from '../session';

/**
 * What the group has sent to the library (spec 5), for its organizers only: each item's state with
 * the library shows on it. Empty for everyone else, who never subscribes.
 */
export function useGroupLibraryProposals(): readonly LibraryProposal[] {
  const { turnus, role } = useSession();
  const turnusId = turnus?.id ?? null;
  const [proposals, setProposals] = useState<readonly LibraryProposal[]>([]);
  useEffect(() => {
    if (turnusId === null || role !== 'admin') {
      setProposals([]);
      return;
    }
    return subscribeGroupLibraryProposals(db, turnusId, (state) => {
      if (state.status === 'ready') setProposals(state.data);
    });
  }, [turnusId, role]);
  return proposals;
}
