import { useEffect, useMemo, useState } from 'react';

import { db } from '../../data/firebase';
import {
  subscribeOrganizerInvites,
  subscribeOrganizerMemberships,
} from '../../data/repositories/organizers';
import { subscribePlayers } from '../../data/repositories/players';
import type { Subscription } from '../../data/subscriptions';
import {
  type GroupMembership,
  listOrganizers,
  type OrganizerInvite,
  type OrganizerRow,
  sortInvites,
} from '../../domain/organizers';
import type { Player } from '../../domain/types';
import { useSession } from '../session';

const LOADING = { status: 'loading' } as const;

export interface OrganizersState {
  /** `null` while loading. */
  readonly rows: readonly OrganizerRow[] | null;
  readonly invites: readonly OrganizerInvite[];
  readonly failed: boolean;
}

/**
 * A group's organizers and unused invites (spec 2), live while the list is open: the admin
 * memberships, the roster to name their characters, and the invites. Works for an organizer of the
 * group and for the app owner alike; the rules let both read all three.
 */
export function useOrganizers(turnusId: string, memberEpoch: number, now: number): OrganizersState {
  const { uid } = useSession();
  const [memberships, setMemberships] = useState<Subscription<readonly GroupMembership[]>>(LOADING);
  const [players, setPlayers] = useState<Subscription<readonly Player[]>>(LOADING);
  const [invites, setInvites] = useState<Subscription<readonly OrganizerInvite[]>>(LOADING);

  useEffect(() => {
    const stops = [
      subscribeOrganizerMemberships(db, turnusId, setMemberships),
      subscribePlayers(db, turnusId, setPlayers),
      subscribeOrganizerInvites(db, turnusId, setInvites),
    ];
    return () => stops.forEach((stop) => stop());
  }, [turnusId]);

  return useMemo(() => {
    const failed = [memberships, players, invites].some((state) => state.status === 'error');
    const rows =
      memberships.status === 'ready' && players.status === 'ready'
        ? listOrganizers(memberships.data, players.data, memberEpoch, uid)
        : null;
    const liveInvites = invites.status === 'ready' ? sortInvites(invites.data, now) : [];
    return { rows, invites: liveInvites, failed };
  }, [memberships, players, invites, memberEpoch, uid, now]);
}
