import { expectTypeOf, it } from 'vitest';
import type { z } from 'zod';

import type { GroupSetup } from '../../../domain/group';
import type { LedgerEntry } from '../../../domain/ledger';
import type { LibraryReward, LibraryTask, StoredTask } from '../../../domain/library';
import type { LibraryProposal } from '../../../domain/libraryProposal';
import type { PairNotice } from '../../../domain/pairNotice';
import type { Ballot, Poll } from '../../../domain/poll';
import type { Proposal, ProposalNotice } from '../../../domain/proposal';
import type { RoundResult } from '../../../domain/roundResult';
import type {
  ActiveTask,
  Player,
  Purchase,
  Reservation,
  Reward,
  RewardBid,
  Task,
  TurnusSettings,
} from '../../../domain/types';
import { libraryRewardSchema, libraryTaskSchema, rewardSchema, taskSchema } from '../catalog';
import { ledgerEntrySchema } from '../ledger';
import { pairNoticeSchema, proposalNoticeSchema } from '../notice';
import { activeTaskSchema, playerSchema } from '../player';
import { ballotSchema, pollSchema } from '../poll';
import { libraryProposalSchema, proposalSchema } from '../proposal';
import { purchaseSchema } from '../purchase';
import { reservationSchema } from '../reservation';
import { rewardBidSchema } from '../rewardBid';
import { roundResultSchema } from '../roundResult';
import { turnusSchema } from '../turnus';

/**
 * The domain types are hand-written (they must not depend on zod), so these type-level
 * assertions keep each schema and its domain type in sync (spec 15.6) — a drift in either
 * shape fails `npm run typecheck`.
 *
 * `exactOptionalPropertyTypes` makes zod's `?: T | undefined` optionals non-identical to
 * the domain's `?: T`. For exact-shape schemas we therefore assert that every domain value
 * is a valid parse output (`toExtend`) plus exact key parity. For documents that are a
 * deliberate superset of the pure type (turnus, task, purchase carry extra storage-only
 * fields) we assert the parsed shape provides everything the domain type needs.
 */
it('schemas stay compatible with the domain types', () => {
  expectTypeOf<Player>().toExtend<z.infer<typeof playerSchema>>();
  expectTypeOf<keyof z.infer<typeof playerSchema>>().toEqualTypeOf<keyof Player>();

  expectTypeOf<ActiveTask>().toExtend<z.infer<typeof activeTaskSchema>>();
  expectTypeOf<keyof z.infer<typeof activeTaskSchema>>().toEqualTypeOf<keyof ActiveTask>();

  expectTypeOf<Reward>().toExtend<z.infer<typeof rewardSchema>>();
  expectTypeOf<keyof z.infer<typeof rewardSchema>>().toEqualTypeOf<keyof Reward>();

  expectTypeOf<Reservation>().toExtend<z.infer<typeof reservationSchema>>();
  expectTypeOf<keyof z.infer<typeof reservationSchema>>().toEqualTypeOf<keyof Reservation>();

  expectTypeOf<RewardBid>().toExtend<z.infer<typeof rewardBidSchema>>();
  expectTypeOf<keyof z.infer<typeof rewardBidSchema>>().toEqualTypeOf<keyof RewardBid>();

  expectTypeOf<z.infer<typeof taskSchema>>().toExtend<Task>();
  expectTypeOf<z.infer<typeof taskSchema>>().toExtend<StoredTask>();
  expectTypeOf<StoredTask>().toExtend<z.infer<typeof taskSchema>>();

  // A library item is the pure one plus when it was last saved.
  type StoredLibraryTask = Omit<z.infer<typeof libraryTaskSchema>, 'updatedAt'>;
  expectTypeOf<StoredLibraryTask>().toExtend<LibraryTask>();
  expectTypeOf<LibraryTask>().toExtend<StoredLibraryTask>();
  expectTypeOf<keyof StoredLibraryTask>().toEqualTypeOf<keyof LibraryTask>();
  type StoredLibraryReward = Omit<z.infer<typeof libraryRewardSchema>, 'updatedAt'>;
  expectTypeOf<StoredLibraryReward>().toExtend<LibraryReward>();
  expectTypeOf<LibraryReward>().toExtend<StoredLibraryReward>();
  expectTypeOf<keyof StoredLibraryReward>().toEqualTypeOf<keyof LibraryReward>();

  type StoredSetup = NonNullable<z.infer<typeof turnusSchema>['setup']>;
  expectTypeOf<StoredSetup>().toExtend<GroupSetup>();
  expectTypeOf<GroupSetup>().toExtend<StoredSetup>();
  expectTypeOf<z.infer<typeof purchaseSchema>>().toExtend<Purchase>();
  expectTypeOf<z.infer<typeof turnusSchema>>().toExtend<TurnusSettings>();
  expectTypeOf<z.infer<typeof ledgerEntrySchema>>().toExtend<LedgerEntry>();

  // A stored round result is the pure one plus its server-stamped `createdAt`, both ways round.
  type StoredRoundResult = Omit<z.infer<typeof roundResultSchema>, 'createdAt'>;
  expectTypeOf<StoredRoundResult>().toExtend<RoundResult>();
  expectTypeOf<RoundResult>().toExtend<StoredRoundResult>();
  expectTypeOf<keyof StoredRoundResult>().toEqualTypeOf<keyof RoundResult>();

  // A stored notice is the pure one less its recipient (the path), plus its id and `createdAt`.
  type StoredNotice = Omit<z.infer<typeof pairNoticeSchema>, 'id' | 'createdAt'>;
  type SentNotice = Omit<PairNotice, 'to'>;
  expectTypeOf<StoredNotice>().toExtend<SentNotice>();
  expectTypeOf<SentNotice>().toExtend<StoredNotice>();
  expectTypeOf<keyof StoredNotice>().toEqualTypeOf<keyof SentNotice>();
  type StoredProposalNotice = Omit<z.infer<typeof proposalNoticeSchema>, 'id' | 'createdAt'>;
  expectTypeOf<StoredProposalNotice>().toExtend<ProposalNotice>();
  expectTypeOf<ProposalNotice>().toExtend<StoredProposalNotice>();
  expectTypeOf<keyof StoredProposalNotice>().toEqualTypeOf<keyof ProposalNotice>();

  expectTypeOf<z.infer<typeof proposalSchema>>().toExtend<Proposal>();
  expectTypeOf<Proposal>().toExtend<z.infer<typeof proposalSchema>>();
  expectTypeOf<z.infer<typeof libraryProposalSchema>>().toExtend<LibraryProposal>();
  expectTypeOf<LibraryProposal>().toExtend<z.infer<typeof libraryProposalSchema>>();

  expectTypeOf<Poll>().toExtend<z.infer<typeof pollSchema>>();
  expectTypeOf<keyof z.infer<typeof pollSchema>>().toEqualTypeOf<keyof Poll>();

  // A stored ballot is the pure one plus its doc id.
  type StoredBallot = Omit<z.infer<typeof ballotSchema>, 'id'>;
  expectTypeOf<StoredBallot>().toExtend<Ballot>();
  expectTypeOf<Ballot>().toExtend<StoredBallot>();
  expectTypeOf<keyof StoredBallot>().toEqualTypeOf<keyof Ballot>();
});
