import type { Turnus } from '../../../data/schemas/turnus';
import { useOwnerGroups } from '../useOwnerGroups';

/**
 * One group for a page of the app owner's: `undefined` while the groups load, `null` when there is
 * no such group (deleted, or a mistyped link).
 */
export function useOwnerGroup(groupId: string | undefined): Turnus | null | undefined {
  const { groups, failed } = useOwnerGroups();
  if (groups === null) return failed ? null : undefined;
  return groups.find((group) => group.turnus.id === groupId)?.turnus ?? null;
}
