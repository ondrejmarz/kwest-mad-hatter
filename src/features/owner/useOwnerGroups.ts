import { useEffect, useMemo, useState } from 'react';

import { db } from '../../data/firebase';
import { subscribeOrganizerMemberships } from '../../data/repositories/organizers';
import { subscribeAllTurnuses } from '../../data/repositories/turnus';
import type { Turnus } from '../../data/schemas/turnus';
import type { Subscription } from '../../data/subscriptions';
import { type GroupMembership, listOrganizers } from '../../domain/organizers';
import { csCollator } from '../../lib/collator';

export interface OwnerGroup {
  readonly turnus: Turnus;
  /** `null` until the group's memberships are read. */
  readonly organizerCount: number | null;
}

/**
 * Every group for the app owner's page (spec 2), hidden and archived ones too, each with how many
 * organizers it has in its current generation: the open groups first, then by name. `null` while
 * loading; `failed` when the groups can't be read.
 */
export function useOwnerGroups(): {
  readonly groups: readonly OwnerGroup[] | null;
  readonly failed: boolean;
} {
  const [turnuses, setTurnuses] = useState<Subscription<readonly Turnus[]>>({ status: 'loading' });
  const [memberships, setMemberships] = useState<Record<string, readonly GroupMembership[]>>({});

  useEffect(() => subscribeAllTurnuses(db, setTurnuses), []);

  // One listener per group; a new or renamed list of groups re-attaches them.
  const ids = turnuses.status === 'ready' ? turnuses.data.map((turnus) => turnus.id).join('|') : '';
  useEffect(() => {
    if (ids === '') return undefined;
    const stops = ids.split('|').map((id) =>
      subscribeOrganizerMemberships(db, id, (state) => {
        if (state.status === 'ready') setMemberships((prev) => ({ ...prev, [id]: state.data }));
      }),
    );
    return () => stops.forEach((stop) => stop());
  }, [ids]);

  return useMemo(() => {
    if (turnuses.status !== 'ready') return { groups: null, failed: turnuses.status === 'error' };
    const groups = [...turnuses.data]
      .sort((a, b) => Number(a.archived) - Number(b.archived) || csCollator.compare(a.name, b.name))
      .map((turnus) => {
        const members = memberships[turnus.id];
        return {
          turnus,
          organizerCount:
            members === undefined
              ? null
              : listOrganizers(members, [], turnus.memberEpoch, null).length,
        };
      });
    return { groups, failed: false };
  }, [turnuses, memberships]);
}
