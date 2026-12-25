import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import { db } from '../../data/firebase';
import { subscribeGroupProposals, subscribeMyProposals } from '../../data/repositories/proposals';
import type { Subscription } from '../../data/subscriptions';
import type { Proposal } from '../../domain/proposal';

import { useSession } from './SessionProvider';
import { useMyPlayer } from './useMyPlayer';

const ProposalsContext = createContext<Subscription<readonly Proposal[]> | null>(null);

const NONE = { status: 'ready', data: [], fromCache: false } as const;

/**
 * The proposals waiting in the group (spec 5), one listener for the task and reward lists and the
 * inbox: every one for an organizer, who decides them, and only their own for a player with a
 * character, which is all the rules show them. Without a character there is nothing to show.
 */
export function ProposalsProvider({ children }: { children: ReactNode }) {
  const { turnus, uid, role } = useSession();
  const playerId = useMyPlayer()?.id ?? null;
  const [state, setState] = useState<Subscription<readonly Proposal[]>>({ status: 'loading' });

  useEffect(() => {
    if (turnus === null || uid === null) {
      setState({ status: 'loading' });
      return;
    }
    if (role === 'admin') {
      setState({ status: 'loading' });
      return subscribeGroupProposals(db, turnus.id, setState);
    }
    if (playerId === null) {
      setState(NONE);
      return;
    }
    setState({ status: 'loading' });
    return subscribeMyProposals(db, turnus.id, playerId, setState);
  }, [turnus, uid, role, playerId]);

  return <ProposalsContext.Provider value={state}>{children}</ProposalsContext.Provider>;
}

export function useProposals(): Subscription<readonly Proposal[]> {
  const context = useContext(ProposalsContext);
  if (!context) {
    throw new Error('useProposals must be used within a ProposalsProvider');
  }
  return context;
}
