import { type Firestore, query, where } from 'firebase/firestore';

import type { GroupMembership, OrganizerInvite } from '../../domain/organizers';
import { membersCol, organizerInvitesCol, ownerDoc } from '../paths';
import { parseGroupMembership, parseOrganizerInvite } from '../schemas/organizer';
import { subscribeDoc, subscribeQuery, type Subscription } from '../subscriptions';

/**
 * Whether this account is the app owner (spec 2): its `owners/{uid}` doc exists. Live, so the
 * screen notices the moment the doc is created in the console.
 */
export const subscribeIsOwner = (
  db: Firestore,
  uid: string,
  onState: (state: Subscription<boolean>) => void,
): (() => void) =>
  subscribeDoc(
    ownerDoc(db, uid),
    () => true,
    (state) => onState(state.status === 'ready' ? { ...state, data: state.data === true } : state),
  );

/** The group's organizer memberships, every generation (the domain keeps the current one). */
export const subscribeOrganizerMemberships = (
  db: Firestore,
  t: string,
  onState: (state: Subscription<readonly GroupMembership[]>) => void,
): (() => void) =>
  subscribeQuery(
    query(membersCol(db, t), where('role', '==', 'admin')),
    parseGroupMembership,
    onState,
  );

/** The group's unused organizer invites, expired ones included until someone cancels them. */
export const subscribeOrganizerInvites = (
  db: Firestore,
  t: string,
  onState: (state: Subscription<readonly OrganizerInvite[]>) => void,
): (() => void) => subscribeQuery(organizerInvitesCol(db, t), parseOrganizerInvite, onState);
