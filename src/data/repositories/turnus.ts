import { type Firestore, getDoc, getDocs, query, where } from 'firebase/firestore';

import { roleDoc, turnusDoc, turnusesCol } from '../paths';
import {
  type Membership,
  membershipStatus,
  type MembershipStatus,
  parseMembership,
  parseTurnus,
  type Turnus,
} from '../schemas/turnus';
import { subscribeDoc, type Subscription } from '../subscriptions';

export const subscribeTurnus = (
  db: Firestore,
  t: string,
  onState: (state: Subscription<Turnus | null>) => void,
): (() => void) => subscribeDoc(turnusDoc(db, t), parseTurnus, onState);

/**
 * The client learns its own role from `roles/{uid}` (members are rules-only, spec 4), with the
 * generation it joined in; compared with the turnus's (`membershipStatus`) it says whether it
 * still counts.
 */
export const subscribeMyMembership = (
  db: Firestore,
  t: string,
  uid: string,
  onState: (state: Subscription<Membership | null>) => void,
): (() => void) => subscribeDoc(roleDoc(db, t, uid), parseMembership, onState);

/**
 * A one-shot read of this device's membership in a turnus (spec 3), used to skip the code prompt
 * when a device already belongs to the group it tapped. Anything but `member` needs the code.
 */
export async function getMyMembership(
  db: Firestore,
  t: string,
  uid: string,
): Promise<MembershipStatus> {
  const [roleSnap, turnusSnap] = await Promise.all([
    getDoc(roleDoc(db, t, uid)),
    getDoc(turnusDoc(db, t)),
  ]);
  const membership = roleSnap.exists() ? parseMembership(roleSnap.id, roleSnap.data()) : null;
  const turnus = turnusSnap.exists() ? parseTurnus(turnusSnap.id, turnusSnap.data()) : null;
  return membershipStatus(membership, turnus?.memberEpoch ?? 0);
}

/** The turnus picker lists every non-archived turnus (spec 3a). */
export async function listTurnuses(db: Firestore): Promise<readonly Turnus[]> {
  const snap = await getDocs(query(turnusesCol(db), where('archived', '==', false)));
  return snap.docs
    .map((docSnap) => parseTurnus(docSnap.id, docSnap.data({ serverTimestamps: 'estimate' })))
    .filter((turnus): turnus is Turnus => turnus !== null);
}
