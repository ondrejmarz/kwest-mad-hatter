import { type Firestore, query, where } from 'firebase/firestore';

import type { LibraryProposal } from '../../domain/libraryProposal';
import type { Proposal } from '../../domain/proposal';
import { libraryProposalsCol, proposalsCol } from '../paths';
import { parseLibraryProposal, parseProposal } from '../schemas/proposal';
import { subscribeQuery, type Subscription } from '../subscriptions';

/** Every proposal waiting in the group (spec 5), unordered. Rules show them to organizers only. */
export const subscribeGroupProposals = (
  db: Firestore,
  t: string,
  onState: (state: Subscription<readonly Proposal[]>) => void,
): (() => void) => subscribeQuery(proposalsCol(db, t), parseProposal, onState);

/** The player's own waiting proposals, the only ones rules show a player. */
export const subscribeMyProposals = (
  db: Firestore,
  t: string,
  playerId: string,
  onState: (state: Subscription<readonly Proposal[]>) => void,
): (() => void) =>
  subscribeQuery(
    query(proposalsCol(db, t), where('playerId', '==', playerId)),
    parseProposal,
    onState,
  );

/** What the group has sent to the library and how each went (spec 5); for its organizers. */
export const subscribeGroupLibraryProposals = (
  db: Firestore,
  t: string,
  onState: (state: Subscription<readonly LibraryProposal[]>) => void,
): (() => void) =>
  subscribeQuery(
    query(libraryProposalsCol(db), where('turnusId', '==', t)),
    parseLibraryProposal,
    onState,
  );

/** The proposals waiting on the app owner, from every group. */
export const subscribePendingLibraryProposals = (
  db: Firestore,
  onState: (state: Subscription<readonly LibraryProposal[]>) => void,
): (() => void) =>
  subscribeQuery(
    query(libraryProposalsCol(db), where('status', '==', 'pending')),
    parseLibraryProposal,
    onState,
  );
