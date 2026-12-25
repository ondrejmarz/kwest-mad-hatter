import { collection, doc, type Firestore } from 'firebase/firestore';

/**
 * Every Firestore path lives here as a function (spec 15.6) — no path string appears
 * anywhere else. `db` is a parameter so tests can pass an emulator instance.
 *
 * Layout (spec 4, plus decisions): a turnus owns its game state; `private/**`,
 * `members/**`, `ownerIndex` and `claimGuards` are read by rules only
 * (or admins), never by ordinary clients.
 */

// The library (spec 4): the app owner's tasks and rewards, which a group copies, never links to.
// The collections keep the names of the old global catalog they grew out of.
export const libraryTasksCol = (db: Firestore) => collection(db, 'catalogTasks');
export const libraryTaskDoc = (db: Firestore, id: string) => doc(db, 'catalogTasks', id);
export const libraryRewardsCol = (db: Firestore) => collection(db, 'catalogRewards');
export const libraryRewardDoc = (db: Firestore, id: string) => doc(db, 'catalogRewards', id);
// Organizers' proposals for the library (spec 5), waiting on the owner and kept once decided. An
// approved one gives the library item it makes its own id.
export const libraryProposalsCol = (db: Firestore) => collection(db, 'catalogProposals');
export const libraryProposalDoc = (db: Firestore, id: string) => doc(db, 'catalogProposals', id);

// Turnus root + code/membership docs used by rules.
export const turnusesCol = (db: Firestore) => collection(db, 'turnuses');
export const turnusDoc = (db: Firestore, t: string) => doc(db, 'turnuses', t);
export const configDoc = (db: Firestore, t: string) => doc(db, 'turnuses', t, 'private', 'config');
export const memberDoc = (db: Firestore, t: string, uid: string) =>
  doc(db, 'turnuses', t, 'members', uid);
export const roleDoc = (db: Firestore, t: string, uid: string) =>
  doc(db, 'turnuses', t, 'roles', uid);
export const joinAttemptDoc = (db: Firestore, t: string, uid: string) =>
  doc(db, 'turnuses', t, 'joinAttempts', uid);
export const claimAttemptDoc = (db: Firestore, t: string, uid: string) =>
  doc(db, 'turnuses', t, 'claimAttempts', uid);
// Every membership, read only by the group's organizers and the owner (the list of organizers).
export const membersCol = (db: Firestore, t: string) => collection(db, 'turnuses', t, 'members');
// One-time organizer invites, keyed by their code (spec 2).
export const organizerInvitesCol = (db: Firestore, t: string) =>
  collection(db, 'turnuses', t, 'organizerInvites');
export const organizerInviteDoc = (db: Firestore, t: string, code: string) =>
  doc(db, 'turnuses', t, 'organizerInvites', code);

// The app owner role (spec 2): one doc per owner uid, created by hand in the console.
export const ownerDoc = (db: Firestore, uid: string) => doc(db, 'owners', uid);

// `uid -> playerId` reverse index so rules can resolve "my player" without a query.
export const ownerIndexDoc = (db: Firestore, t: string, uid: string) =>
  doc(db, 'turnuses', t, 'ownerIndex', uid);
// PIN-claim throttle guard, keyed by playerId (5 tries then a 15-minute lockout).
export const claimGuardDoc = (db: Firestore, t: string, playerId: string) =>
  doc(db, 'turnuses', t, 'claimGuards', playerId);

// Public game state within a turnus.
export const playersCol = (db: Firestore, t: string) => collection(db, 'turnuses', t, 'players');
export const playerDoc = (db: Firestore, t: string, playerId: string) =>
  doc(db, 'turnuses', t, 'players', playerId);
export const playerAuthDoc = (db: Firestore, t: string, playerId: string) =>
  doc(db, 'turnuses', t, 'players', playerId, 'private', 'auth');
// A player's coin history (spec 9.1): an append log, one entry per coin-moving event. Auto-id docs.
export const playerLedgerCol = (db: Firestore, t: string, playerId: string) =>
  collection(db, 'turnuses', t, 'players', playerId, 'ledger');
export const playerLedgerDoc = (db: Firestore, t: string, playerId: string, entryId: string) =>
  doc(db, 'turnuses', t, 'players', playerId, 'ledger', entryId);
// A player's account of one evaluated round (spec 6), keyed by that round; written by day evaluation.
export const playerRoundResultsCol = (db: Firestore, t: string, playerId: string) =>
  collection(db, 'turnuses', t, 'players', playerId, 'roundResults');
export const playerRoundResultDoc = (db: Firestore, t: string, playerId: string, day: number) =>
  doc(db, 'turnuses', t, 'players', playerId, 'roundResults', String(day));
// What the other side of a pair left behind tells the player (spec 7); written by that side's commit.
export const playerNoticesCol = (db: Firestore, t: string, playerId: string) =>
  collection(db, 'turnuses', t, 'players', playerId, 'notices');
export const tasksCol = (db: Firestore, t: string) => collection(db, 'turnuses', t, 'tasks');
export const taskDoc = (db: Firestore, t: string, taskId: string) =>
  doc(db, 'turnuses', t, 'tasks', taskId);
export const rewardsCol = (db: Firestore, t: string) => collection(db, 'turnuses', t, 'rewards');
export const rewardDoc = (db: Firestore, t: string, rewardId: string) =>
  doc(db, 'turnuses', t, 'rewards', rewardId);
export const reservationsCol = (db: Firestore, t: string) =>
  collection(db, 'turnuses', t, 'reservations');
export const reservationDoc = (db: Firestore, t: string, playerId: string) =>
  doc(db, 'turnuses', t, 'reservations', playerId);
export const reservationCountsDoc = (db: Firestore, t: string, day: number) =>
  doc(db, 'turnuses', t, 'reservationCounts', String(day));
export const rewardBidsCol = (db: Firestore, t: string) =>
  collection(db, 'turnuses', t, 'rewardBids');
// One sealed bid per (player, reward), so a player may bid on several rewards a day (up to
// `maxActiveRewardsPerPlayer`). The composite id keeps exactly one doc per pair (spec 8).
export const rewardBidDoc = (db: Firestore, t: string, playerId: string, rewardId: string) =>
  doc(db, 'turnuses', t, 'rewardBids', `${playerId}_${rewardId}`);
export const rewardBidCountsDoc = (db: Firestore, t: string, day: number) =>
  doc(db, 'turnuses', t, 'rewardBidCounts', String(day));
// Public live tally of how many current bids aim a punishment at each player, keyed by the day and
// holding a count per target id — a count only, no bidder, so the sealed auction stays secret. A
// target locks once it reaches `maxActivePunishesPerPlayer`; the count moves as bids change (spec 8).
export const punishTargetCountsDoc = (db: Firestore, t: string, day: number) =>
  doc(db, 'turnuses', t, 'punishTargetCounts', String(day));
// First-come marker for a same-day task pick, one doc per (day, task). Create-only for players, so
// the first writer wins the task for the day; the id encodes both so it is unique per day. A pair
// pick carries an `invitee` who must accept before either member gets the task.
export const taskClaimDoc = (db: Firestore, t: string, day: number, taskId: string) =>
  doc(db, 'turnuses', t, 'taskClaims', `${day}_${taskId}`);
export const taskClaimsCol = (db: Firestore, t: string) =>
  collection(db, 'turnuses', t, 'taskClaims');
// Players' proposals for the group (spec 5), one per slot: `{playerId}_{slot}`, slot 0 to 2.
export const proposalsCol = (db: Firestore, t: string) =>
  collection(db, 'turnuses', t, 'proposals');
export const proposalDoc = (db: Firestore, t: string, id: string) =>
  doc(db, 'turnuses', t, 'proposals', id);
export const purchasesCol = (db: Firestore, t: string) =>
  collection(db, 'turnuses', t, 'purchases');
export const purchaseDoc = (db: Firestore, t: string, id: string) =>
  doc(db, 'turnuses', t, 'purchases', id);

// Polls on the board (spec 9.1). A vote is a ballot with an auto id and, in an anonymous poll, no
// name; the voter's own marker (keyed by player, readable only by them) points at it, so a character
// votes once and can change the vote, while nobody else can tell whose ballot is whose.
export const pollsCol = (db: Firestore, t: string) => collection(db, 'turnuses', t, 'polls');
export const pollDoc = (db: Firestore, t: string, pollId: string) =>
  doc(db, 'turnuses', t, 'polls', pollId);
export const pollBallotsCol = (db: Firestore, t: string, pollId: string) =>
  collection(db, 'turnuses', t, 'polls', pollId, 'ballots');
export const pollBallotDoc = (db: Firestore, t: string, pollId: string, ballotId: string) =>
  doc(db, 'turnuses', t, 'polls', pollId, 'ballots', ballotId);
export const pollVoterDoc = (db: Firestore, t: string, pollId: string, playerId: string) =>
  doc(db, 'turnuses', t, 'polls', pollId, 'voters', playerId);
