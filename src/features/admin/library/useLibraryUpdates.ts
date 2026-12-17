import { useMemo } from 'react';

import { useLibrary } from '../../library';
import { useCatalogRewards, useCatalogTasks, useReservationCounts } from '../../session';

import { type UpdateRow, updateRows } from './libraryUpdates';

/**
 * The group's pending library updates, live (spec 4); `null` until the library and the group's
 * catalog are both read.
 */
export function useLibraryUpdates(): readonly UpdateRow[] | null {
  const library = useLibrary();
  const tasks = useCatalogTasks();
  const rewards = useCatalogRewards();
  const counts = useReservationCounts();
  return useMemo(() => {
    if (
      library.tasks.status !== 'ready' ||
      library.rewards.status !== 'ready' ||
      tasks.status !== 'ready' ||
      rewards.status !== 'ready'
    ) {
      return null;
    }
    const reservationCounts =
      counts.status === 'ready' && counts.data !== null ? counts.data.counts : {};
    return updateRows(
      tasks.data,
      rewards.data,
      library.tasks.data,
      library.rewards.data,
      reservationCounts,
    );
  }, [library.tasks, library.rewards, tasks, rewards, counts]);
}
