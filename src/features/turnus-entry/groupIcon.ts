import type { MembershipStatus } from '../../data/schemas/turnus';
import type { IconName } from '../../ui/Icon';

/**
 * The icon a group wears in the entry screen's list: a way in where this device is a member of the
 * group's current generation and a tap goes straight in, a lock where it needs the code (it never
 * joined, or a code reset signed it out). Until the membership is read, or when reading it fails,
 * it is a lock as well: the code dialog is what a tap would bring then anyway.
 */
export function groupIcon(status: MembershipStatus['status'] | undefined): IconName {
  return status === 'member' ? 'login' : 'lock';
}
