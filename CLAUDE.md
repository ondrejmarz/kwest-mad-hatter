# CLAUDE.md

Working notes for AI coding assistants. Humans: see `README.md`.

## What this is

A mobile-first PWA for a game played by a group of people spending a few days together (a
trip, a camp, a retreat). Players join a shared **turnus** (the code's word for one group /
session), pick a daily task, earn coins, and buy rewards — often small punishments for the
others. One admin action per evening ("day evaluation") settles the day and advances the round.

No backend, no Cloud Functions. Firestore (+ Anonymous Auth) is the single source of truth;
all authorization lives in Firestore Security Rules. Designed to fit the free tier.

The app is in real use. Remaining ideas live in "Not yet built" and as GitHub issues; the durable
design lives in this file.

## Commands

- `npm run dev` — Vite + Firestore/Auth emulators + seed, all at once.
- `npm run dev:cloud` — Vite against a real Firebase project (needs `.env`).
- `npm run seed:round` — with `npm run dev` running, fills the `demo` group with a round in play
  (a dozen players, pairs and a group, rewards won, bids, polls; every PIN `0000`) for screenshots.
- `npm run verify` — lint + typecheck + unit tests + build. Run before proposing a commit.
- `npm run test:unit` / `npm run test:watch` — Vitest unit tests.
- `npm run test:rules` — Firestore rules tests inside the emulator (needs a JRE).
- `npm run test:coverage` — coverage (domain must reach 100% branch).
- `npm run lint` / `npm run format`.
- `npm run rules:wiki` — renders the English rules to `wiki/Rules.md` (clone the GitHub wiki into
  the gitignored `wiki/`, then commit and push there).

Requires Node >= 20 and, for the emulator, a JDK (21).

## Architecture (enforced, not suggested)

Layers, each may import only from the ones below it. Enforced by
`eslint-plugin-boundaries` — CI fails on violations.

```
app        -> features, ui, data, platform, domain, i18n, lib
features   -> ui, data, platform, domain, i18n, lib
data       -> domain, platform, lib
ui         -> i18n, lib
platform   -> lib
i18n       -> domain (types only; may use React for its provider)
domain     -> lib            (NEVER react or firebase)
lib        -> (nothing)
```

Hard rules:

- **`domain/` is pure.** No `firebase`, no `react`, no `Date.now()`, `Math.random()`,
  or `crypto.randomUUID()`. Time and randomness are inputs. Enforced by
  `no-restricted-imports` AND `tests/architecture/domainPurity.test.ts`.
- **All game rules live in `domain/` as pure functions returning `Result<T, DomainError>`.**
  Expected failure is a value, not an exception. Exceptions mean programmer error.
- **`runTransaction` only in `data/transactions/`.** Each transaction: read -> call a
  pure domain function -> write. No `if` over game rules inside a transaction.
- **No Czech text outside `i18n/`.** Domain returns error codes; `i18n/` renders them.
- **Firestore is the state store.** No Redux/Zustand/TanStack Query for server data —
  `onSnapshot` is already reactive and cached.
- **Timestamps are always `serverTimestamp()`.** Name sorting always `Intl.Collator('cs')`.

## Conventions

- Named exports only (no `export default`, except tool config files).
- Barrel `index.ts` only at a feature's boundary.
- Branded id types (`PlayerId`, `TaskId`, ...). `readonly` in domain types. No `any`.
- One component per file; ~200 lines is a split signal.
- No `useEffect` for derived data — compute in render / `useMemo`.
- **Manual E2E scenario:** `docs/testing/test-scenario.md` walks the whole game on three devices
  with exact expected balances (test catalog in `docs/testing/*.tsv`). New or changed user-facing
  behaviour extends it in the step where players meet it, keeping the balance table in sync.
- **Rules text:** the rules screen reads `src/i18n/rules/` (shared structure + cs/en/de text). A
  change to game behaviour updates the rules in all three languages in the same commit and bumps
  `RULES_CHECKED_AT` (its doc comment has the `git log` that lists what changed since). Plain
  text only: no bold, no dashes as punctuation (a test enforces it). The wiki page is generated,
  never edited by hand.
- Conventional commits. **Propose commits; the human runs them.**
- Keep the repo looking hand-written. `CLAUDE.md` is fine; avoid other "AI wrote this" traces.

## Locked decisions (game rules & data model)

- **React 19 + Vite 8 + TS 6 + Tailwind 3.** Tailwind stays v3 for the typed
  `tailwind.config.ts` tokens.
- **Trilingual UI (cs/en/de)** via a small typed dictionary layer + `LocaleProvider` (no
  i18next). Names still sort with `Intl.Collator('cs')`.
- **Coin formula:** one fixed rule, `coinReward = 80 + 20 * difficulty` (100 easiest … 200
  hardest) in `deriveReward` — no per-turnus coefficient, overridable per task via
  `manualCoins`. Failing a task costs a flat, turnus-wide `failPenalty` (same for everyone,
  independent of the task); not picking one at all costs `noPickPenalty`. Both applied at
  settlement. Kept in one place so it can be rebalanced.
- **The UI says "kolo" (round), the code says day.** An evaluation need not happen once a day, so
  every user-facing string speaks of the current / next round (cs `probíhající` / `příští kolo`,
  en current / next round, de laufende / nächste Runde) — never today / tomorrow. Identifiers
  (`currentDay`, `dayLocked`, `nextDayCategories`, `todayPick`, …) keep "day" to spare a data
  migration.
- **Daily lock is admin-controlled**, not clock-driven (no backend, never trust the client
  clock). A boolean `dayLocked` on the turnus, flipped by an admin action and enforced by
  rules, freezes every task and reward action for the day until evaluation: task selection,
  reward bids, and reservation changes alike — reserving, answering an invite, cancelling a
  reservation, and placing, changing or withdrawing a bid are all blocked. The UI hides the
  frozen actions rather than offering ones the rules would reject. The lock lives exactly as long as the evaluation dialog
  (`EvaluationDialog` locks on mount, unlocks on unmount), so if the evaluating device dies with
  it open the round would stay locked forever: the board's round card therefore offers an admin an
  explicit "Odemknout kolo" whenever the round is locked and no evaluation dialog is open on this
  device.
- **Reservations and bids are secret.** During the day only the public interest count is
  visible; who won a contested task or reward is revealed at evaluation.
- **Task sizes: solo, pair, group.** A task has `minPlayers`/`maxPlayers`, counting everyone:
  1/1 is solo, 2/2 a pair, anything else (2–4, 3–4, …) a group (`lib/group.taskType`). A **pair**
  is reserved by its initiator with one invitee: `invitees: PlayerId[]` plus
  `responses: {playerId → accepted|declined}`. The invitee answers once in the UI (accepted leaves only "cancel for
  both", declined is final); rules let them touch only their own key. At evaluation the pair
  competes only if the partner accepted (else it expires), with the poorer member's balance and
  the initiator's reservation time. A **group** is reserved individually, with no invitees
  (`createReservation` drops them): `buildClaims` pools the reservers per task at evaluation;
  below `minPlayers` the pool expires for everyone, above `maxPlayers` the poorest fill the seats
  (ties: earlier reservation), and the survivors become one claim. Groups can't be taken for the
  current round.
- **A pair is done together or not at all.** Once the partner has accepted, either member
  cancelling the pair's reservation, reserving something else, or accepting another pair cancels
  it for BOTH (the reservation doc is deleted; the rules let the accepted partner delete the
  initiator's doc; `dropReservation` also clears both "has a reservation" flags). In the current
  round, a member switching away from a pair task (`pickTaskNow`, or joining another pair via
  `acceptPairPick`) clears the partner's `activeTask` too: `ActiveTask.partnerIds` (defaulted `[]`
  for old docs) names the partner, domain `partnerToRelease` decides, and the
  `releasesAbandonedPair` rule allows clearing someone else's task only when its single partner no
  longer holds it after the write. An accepted current-round pair can also be called off for both
  from its invite card on the profile (`leavePairTask`): both lose the task and need a pick again, its claim is
  released, and the rules let a member clear their own pair task only in that same commit and only
  while switching is allowed (`leavesPairTask`; before, two members clearing each other slipped past
  the switch setting). Whoever is left behind hears about it: the commit that ends a pair writes a
  `PairNotice` (domain `pairNotice`: `pairCancelled`, `inviteWithdrawn`, `partnerLeft`) into their
  `players/{pid}/notices`, and the rules accept such a write only alongside the very change it
  reports (the reservation gone or replaced, the pending pick deleted, the partner's task cleared)
  and under the sender's real name. Groups of 3+ are not cascaded.
- **Task types are synthetic categories.** The three types (solo/pair/group, derived from the
  size interval by `lib/group.taskType`) double as reserved category keys
  `@type:{solo,pair,group}` (`TYPE_KEYS`). The admin's open-day set
  (`currentDay`/`nextDayCategories`) and the list's one category filter carry these keys
  alongside real tags; eligibility (`isCategoryOpen`) matches a task if any real tag OR its
  type key is open (a UNION — opening "pairs" opens every pair). No new field, no rules change.
- **Same-day pick (`pickTaskNow`).** First-come via a create-only marker
  `taskClaims/{day}_{taskId}` (contention on that one doc picks the winner). Domain builds the
  solo `ActiveTask`; the transaction reads the marker → domain check → creates the marker +
  sets the player's `activeTask` + `needsPick=false`. The rule lets a player write ONLY their
  own `activeTask`+`needsPick` and validates the stored coins against the catalog task (no
  self-inflation); `taskClaims` is create-only for players. UI: "Vzít na probíhající kolo" among
  the task's actions when the task is open in the current round (`features/tasks/taskOptions`
  decides what a task offers, `TaskTakeScreen` takes it). A pending same-round pair invite
  already locks its task, so the list's `takenBy` (`features/tasks/taskList.takenInRoundBy`) counts
  it as taken for everyone but its two members. Declining marks the claim `declined` instead of
  deleting it, so the initiator sees the answer too; a declined claim no longer holds the task
  (`schemas/taskClaim.holdsTask`), and the next claim simply overwrites it (a rules update branch
  that acts as a create). A claim whose holders have all moved on may be deleted by anyone
  (`claimAbandoned` rule; `acceptPairPick` releases the members' old claims), so a left task never
  stays blocked. Both invite kinds show as one `PairInviteCard`: on the board while they wait on
  the player's answer, in the profile's player card while they last (see "Čeká na tebe"). Task-action
  failures map to their own message (`features/tasks/taskErrorKey`), never a blanket "offline".
- **Rewards are a sealed-bid auction.** Min price = starting bid, players may bid higher, only
  the interest _count_ is public. One sealed bid per (player, reward), keyed
  `rewardBids/{playerId}_{rewardId}` (secret like a reservation), so a player may bid on several
  rewards a day — up to `maxActiveRewardsPerPlayer`, enforced as a UI guard on placing a bid and
  authoritatively at evaluation as a per-player win cap. Resolved at evaluation by pure
  `resolveAuctions` (folded into `resolveRollover`): rewards in catalog order, highest bid wins,
  ties → earlier bid, then the smaller player id (`compareBids`); the winner must afford it on the
  post-settle balance (else it forfeits to the next, or goes unsold — **no escrow**), and a player
  who already won `maxActiveRewardsPerPlayer` that evening is skipped so a further reward falls to
  the next bidder. Winners get a `Purchase` doc (id `${day}_${rewardId}`).
- **Punishment targeting.** A `punish_someone` reward carries a `minTargets`/`maxTargets`
  range; targets are picked at BID time (`RewardBid.targetIds`). A live public per-day tally
  `punishTargetCounts/{day}` guards bidding — a target is locked only while
  `maxActivePunishesPerPlayer` current bids aim at it, freed the moment one changes (counts
  only, no bidder → secret-safe); `createBid` refuses a newly-added target already at the cap.
  The real, capped assignment happens at evaluation via pure `assignPunishTargets`
  (highest-bid-first; over-cap picks dropped and the shortfall auto-filled to `minTargets` from
  the least-targeted free players, tie-broken by a `seed`-shuffle of the day so it rotates
  fairly — still deterministic). Final targets land on `Purchase.targetIds`/`targetNames`.
  `punish_all` targets everyone except the buyer (no explicit `targetIds`), not subject to the
  punish cap. Effect is record-only (counsellors enact off-app).
- **Purchase limits:** `maxActiveRewardsPerPlayer` caps how many rewards one player can bid on
  (UI guard) and win (evaluation) in a day — all forms count. `maxActivePunishesPerPlayer` caps
  how many times a player is a target of others' `punish_someone`. (An earlier instant-purchase
  path, `domain/purchase.validatePurchase`, still encodes the old per-round limit but is unused by
  the auction flow.)
- **Character ownership is multi-device:** `ownerUids: string[]`. **Every claim needs the
  4-digit PIN** — even the first on an empty character — so nobody grabs the wrong one. **One
  device owns one character:** claiming a new one releases the old (removes this uid via
  `releasesOwnership`); a character may still have several devices. A character can be claimed
  only after admin approval. (5-try/15-min lockout still deferred.) The device's `ownerIndex` is
  what lets it act as the character (`hasPlayer`), so the two never part: `releasesOwnership`
  demands the index stop pointing at the character in the same commit, and an admin releasing a
  character from all devices (`releasePlayerDevices`) deletes every listed device's index with it.
  The owner changes the PIN from the profile ("Postava": device count, change PIN on its own
  screen `/profile/pin`, disconnect this device) by proving the current one through a
  claimAttempt (`changesOwnPin` rule, `changeOwnPin`); an admin sets one without the old
  (`setPlayerPin`, on the player's "Přístup k postavě" screen). The PIN is never readable, not
  even by its owner or an admin.
- **Character names are unique in a group**, approved and pending alike, compared with
  `Intl.Collator('cs', { sensitivity: 'base' })` so case and accents don't count
  (`domain/playerName.isNameTaken`). Checked on creating (`CreatePlayerScreen`) and renaming
  (`PlayerRenameScreen`); the client checks it, the rules don't.
- **Group code reset = a new membership generation.** `memberEpoch` on the turnus (default 0) and
  `epoch` on every members doc (mirrored on `roles`, default 0, so older docs are generation 0).
  `isMember` counts a membership only in the current generation, and `hasPlayer` requires
  `isMember`, so a device left behind can neither read nor act through its character. An admin's
  "Změnit kód skupiny" (`resetGroupCode`) writes the new `playerCode`, bumps `memberEpoch` and
  carries only their own members/roles docs into it, all in one batch (a dedicated members rule
  branch). Everyone else, other admins too, must enter the new code; `joinTurnus` joins into the
  current generation. Characters stay with their devices (the `ownerIndex` survives); the admin code
  does not change. The client compares its role doc's `epoch` with the turnus
  (`membershipStatus`): stale drops the role in `SessionProvider` (`codeChanged`), and the entry
  screen says why and asks for the new code. Server-enforced on purpose: a client-only sign-out
  would be cosmetic.
- **Purchase coins deduct atomically** in one transaction (instant balance, no overdraft),
  with rules linking the coin decrease to a matching `purchase`.
- **Turnus settings** are admin-editable (`startingCoins`, `failPenalty`, `noPickPenalty`,
  `allowNegativeBalance`, `maxActiveRewardsPerPlayer`, `maxActivePunishesPerPlayer`,
  `publicProfiles`, `allowTaskSwitch`) via `updateTurnusSettings` (plain `updateDoc`; rules
  already allow `isAdmin` to update the turnus doc). `allowTaskSwitch` ("Lze měnit probíhající
  úkoly", schema default ON = the old behaviour): when off, a player who already holds a task this
  round can't swap it — no switch, no same-round pair to initiate or accept. Players without a task
  still take one. Enforced by domain (`TASK_SWITCH_DISABLED`, checked last in `canTakeToday` so the
  UI can say "free, but switching is off"; `canJoinPairPick`) and rules (`switchAllowed`). Only the
  app owner founds a group (below); its wizard reuses these fields (`SettingsFields`) with the
  defaults in `domain/group.DEFAULT_GROUP_SETTINGS`.
- **Admin self-downgrade (`leaveAdmin`).** An admin can drop back to player (a batch removes
  their `members`+`roles` admin→player), allowed by a dedicated self-downgrade rule.
- **Three roles: app owner, organizer, player** (the UI says organizátor, the code admin). The
  **app owner** (správce aplikace) is an account with an `owners/{uid}` doc made by hand in the
  console (rules: readable by that account only, never writable; `isOwner()`). The owner signs in
  with Google by linking it to the device's anonymous account (`linkWithPopup`, `data/ownerAuth`),
  so the uid and its memberships stay; a Google account already linked to another device signs in
  as that one instead (`signInWithCredential`) and the page says this device's groups need their
  codes again. The owner founds groups in a wizard (next decision: `createGroup` writes the turnus
  doc under its slug, hidden with `archived: true`, fresh-game values that `validNewTurnus` checks
  field by field and the founding plan `setup`, and `private/config` with the `playerCode` and no
  admin code; `finishGroup` later clears the plan with the first organizer invite), opens or
  archives and renames them (the owner may change only `archived` and `name`, and clear `setup`),
  switches a group's admin code off (`disableAdminCode`), and lists, invites and
  demotes its organizers. The
  owner does **not** see into groups: members, the roster, the invites and the tasks and rewards (a
  new group may copy them), never reservations, bids, round results or a ledger that public
  profiles don't open (a rules test pins it). To play or
  organize, the owner joins like anyone. **Organizers** come from one-time invites,
  `turnuses/{t}/organizerInvites/{code}` (8 characters of `lib/codeAlphabet` from
  `platform/random`, valid 24 h against `request.time`), made by the group's organizers or the
  owner. `joinTurnus` redeems one like a code: the rules accept an admin membership only alongside
  the deletion of a live invite (`redeemsInvite`, `!existsAfter`), so it works once. The shared
  admin code keeps working until the owner switches it off. Organizers and the owner read `members`
  (`domain/organizers.listOrganizers`) and the invites (to list and cancel the unused ones); either
  demotes another organizer, members and roles to player in one batch (`removeOrganizer`,
  `demotesOrganizer`), oneself through `leaveAdmin`.
- **Library and copies in a group (Knihovna).** The app owner keeps one library of tasks and
  rewards (`catalogTasks`/`catalogRewards`, read by anyone signed in, written only by `isOwner()`;
  `validLibrarySave` demands `version` 1 on create and exactly one more on every edit, stamped
  `updatedAt`; never deleted, switched off with `active`). A group never links to it, it takes a
  **copy**: a running game must not change under the players when the library does, and every
  group may edit its own. A copy keeps the library item's id; an item the group makes itself gets
  an auto id. Every group item carries `origin` (`library` | `group`), `sourceId` and
  `sourceVersion` (the library item and the version taken; null for the group's own) and
  `modified` (an organizer's edit or a TSV re-import that changes a copy's content sets it,
  `domain/library.editMarksModified`); schema defaults read older items as the group's own, so no
  migration. **Founding** is a wizard on the owner's page (`/owner/new`: Základ, Nastavení, Úkoly,
  Odměny, Shrnutí; or "Zkopírovat ze skupiny…" instead of the middle three, which takes the
  settings through `groupSettingsOf` and every task and reward, inactive ones too, keeping their
  `sourceId`/`sourceVersion`; for that the owner may read any group's tasks and rewards, nothing
  else). `createGroup` writes the hidden group with its plan `setup` (`copyFrom`, `taskIds`,
  `rewardIds`), `fillGroup` copies what the plan names and the group lacks in batches of at most
  500 writes (`data/batches`), `finishGroup` clears `setup` and creates the first organizer invite
  in one commit. While `setup` is set (`founding(t)` in the rules) nobody joins, only the owner
  writes the group's items, the group can't be opened, and the owner may delete it
  (`deleteUnfinishedGroup`). The owner's list marks such a group "Rozpracovaná" and
  `/owner/finish/:slug` finishes it, copying only what is missing so a founding cut off halfway
  resumes, or deletes it. Picking is `features/library/LibraryPicker`: "Vše", "Podle kategorií"
  (task types, reward forms and tags as keys) and "Po jednom" with search and filters all work on
  one selection (pure `domain/librarySelection.selectLibraryItems`); only active library items are
  offered and what the group has is greyed out. In a group the organizer has "Přidat z knihovny"
  (a book icon beside "+" on Úkoly and Odměny, `/tasks/library`, `/rewards/library`) and
  "Aktualizace z knihovny" with a count in "Organizátor" (`/profile/library-updates`): every copy
  whose `sourceVersion` is behind the library, field by field (`diffLibraryItem`; an empty diff is
  no update), taken one by one or all at once. **Taking an update** overwrites the copy's content
  and manual coins with the library's, sets `sourceVersion` and clears `modified`; whether it is
  active and who has done it stay the group's. A `modified` copy is offered with the warning that
  the update overwrites the group's edits, and a task says how many reservations for the next
  round it carries, which the evaluation then judges by the new version (a player doing it now
  keeps the `activeTask` snapshot). The library has its own TSV import (matched by the Czech name;
  a row that changes nothing leaves the version alone) and the group's task and reward forms
  (`TaskForm`, `RewardForm`).
- **Rules can't run queries** — a `uid -> playerId` index doc backs "my player" checks.
- **No audit-event log.** An earlier write-only `turnuses/{t}/events` collection (nothing read
  it, it flooded the DB) was removed entirely — paths, schema, repo, rules match, and the
  domain event generation. The per-player coin ledger (below) is now the one place coin history
  lives; `adjustCoins`' note is stored there.
- **Coin history = a per-player ledger (spec 9.1, Phase 1).** Every coin-moving event is one
  signed entry in `players/{pid}/ledger` (append log, auto-id): a `task` settlement (delta +
  outcome + task name), a won `reward` (−paid bid + reward name + form), or an admin `adjust`
  (± the applied post-floor change + the note). Written only by admin-run transactions
  (`runRollover` builds them in `resolveRollover`'s `ledger`; the organizer's own changes go
  through `writeAdjustment` in `data/transactions/shared`, which floors with domain
  `previewAdjustment`, the same numbers the coin screens preview). `adjustCoins` changes one player;
  `adjustCoinsMany` the chosen players in one transaction, each floored on their own balance with
  an entry of their own, capped at `MAX_BULK_ADJUST_PLAYERS` (250: two writes each under
  Firestore's 500 per transaction) with a `TOO_MANY_PLAYERS` error, not a crash. **An undo never
  deletes:** `revertAdjustment` writes the opposite change, floored, with `revertsId` pointing at
  the original and stamps `revertedBy` on the original in the same commit (both nullable, default
  null for older entries). `planRevert` refuses a non-adjustment, an undone entry, an undo itself
  and a change the floor would flatten to nothing or turn into a gift; the confirmation says up
  front when only part comes back. The organizer sees "Vrátit" on a live adjustment in any coin
  history (`LedgerHistory onRevert`, `features/profile/RevertAdjustDialog`); everyone sees
  "Vráceno" on an undone one. The undo's note is worded by the client ("Vráceno: <note>").
  **The opening balance is never stored** — it is derived as `coins − Σ delta`
  (`domain/ledger.deriveOpeningBalance`), so the history always reconciles to the live balance and
  a player who predates the ledger needs no migration. `seq` (append index) breaks `createdAt`
  ties so a settlement sorts before the reward it paid for. The own-card detail shows a 2×2 stats
  grid (`derivePlayerStats`: tasks completed, rewards won, coins earned, coins spent) then the
  history. Rules let the character's owner and admins read the ledger, and every member while
  public profiles are on (below).
- **Public profiles (ledger Phase 2).** The turnus setting `publicProfiles` (default OFF) widens
  the ledger read rule to every member (`isMember(t) && publicProfiles(t)`), characterless ones
  too, and adds two views to Profil. "Zobrazit více" on Statistiky opens `LeaderboardDialog`: one
  stat at a time from a top-right `Select` (remembered per device), the best 5 places, equal
  values sharing a place (1, 1, 3) in name order. A viewer outside them takes the fifth row with
  their real place after a "…" gap; without a character it is just the top (pure
  `domain/leaderboard.rankLeaderboard`). The full history (`LedgerHistoryDialog`) gains a
  top-right player picker, starting on the own character (else the first by name). Stats stay
  derived from each ledger, never stored on the player, so the board can't drift from the
  history; the price is one listener per approved player (`subscribePlayerLedgers`), mounted only
  while the leaderboard is open. Turning the setting off hides the leaderboard and falls back to
  the own history. Others' reservations or lost bids can't be shown: evaluation deletes both, and
  the round results that keep them stay private.
- **Evaluation order: settle → auction → reservations** (changed 2026-10-09, it used to rank
  reservations before the auction). The auction pays from the post-settle balance, and the poorer
  rule then ranks on the final balance, after the auction: the balances everyone sees once the
  round is evaluated are exactly the ones that decided a contested task. Winning a reward makes
  its buyer poorer and so ahead for a contested task; losing bids move nothing (no escrow), and
  winners and prices are public after evaluation anyway, so nothing secret leaks into the ranking.
- **Round results (`players/{pid}/roundResults/{day}`).** Evaluation deletes reservations and
  bids, so it stores each approved player's account of the round while it still has them: the
  settled task (with the pre-floor `nominal`), the balances before, after the settlement and after
  the auction, the reservation outcome (`won` with a rival count; `lost` with the winners, both
  final balances and a `rankReason` of poorer / earlier / order; `pairUnanswered`,
  `pairDeclined`, `groupTooSmall`, `groupFull`), invites that lapsed unanswered, every bid (`won`
  with the final and the cap-dropped punishment targets, `outbid` with the winning amount,
  `unaffordable` with the balance it was checked against, `limit`) and the punishments landing on
  the player. Pure `buildRoundResults` builds them in `resolveRollover` from what `buildClaims`
  (`dropped`), `assignTasks` (`outcomes`) and `resolveAuctions` (`auctions`) report; `runRollover`
  writes one doc per player in the same transaction. Spelled out on purpose (names, amounts,
  balances): a view shows it as is and never derives an outcome from other docs. Only the owner
  and admins read it, public profiles or not, since it holds secret bids. A loser learns the
  winner and the winning amount (the price was already on the public purchase); a winner learns
  only how many lost, never who. Players see it in `features/rounds`: `RoundResultsProvider`
  (innermost in `GameProviders`) reads the doc of round `currentDay − 1` straight by id and pops
  `RoundResultDialog` up the first time a device sees it (`kwest.results.seen.{turnus}.{player}`),
  but only once no other `Dialog` is open (`ui/openDialogs` counts them), so it never lands on top
  of what the player is doing. `describeRoundResult` turns it into lines (verdict, coins, plain
  reasons); the board's "Čeká na tebe" lists it with `summarizeRoundResult` and opens it again until
  the player accepts it ("Přijmout", there or in the dialog; `kwest.results.accepted.{turnus}.{player}`).
  Its `pending` flag (not yet seen here) holds back the invite pop-up.
- **Evaluation wizard** (`features/admin/evaluation/EvaluationWizard`): three steps in the order
  the evaluation runs, each showing the same `resolveRollover` result the transaction writes. Step
  one ticks who completed (`completionList` puts pair and group partners side by side and players
  without a task last; "Všichni splnili"; each row shows its live coin delta, a chevron unfolds the
  task description). Step two lists every reward that drew a bid with its winner and amount, or
  unsold (`preview.auctions`). Step three shows every player's final balance next to their
  reservation outcome, smallest balance first, from the round results (`reservationRows`). Only
  step one asks anything; "Dokončit" runs `runRollover` and shows its failure (offline included)
  instead of closing. The dialog ignores a tap beside it (`Dialog closeOnBackdrop={false}`), and
  the ticks persist per device (`kwest.eval.ticks.{turnus}`: the round plus a `player/task` key per
  tick, so a tick never survives into another round or onto a task the player switched to), so a
  closed dialog or a killed app resumes where it stopped.
- **Navigation (variant B).** No header: five icon tabs in a floating bar over the bottom
  (Nástěnka `/board`, Úkoly, Odměny, Hráči `/players`, Profil; `ui/NavBar` over `ui/TabBar`,
  `ui/Icon`), each screen opening with its own heading that scrolls away with it (`AppLayout`; a
  long press on it, `ui/LongPress`, is the hidden admin unlock, which takes the admin code or an
  organizer invite). The bar is rounded, inset from the screen's edges
  like the cards and see-through (`.glass-bar`: translucent surface + backdrop blur), the iOS tab
  bar's shape. A horizontal swipe on a tab's content moves between tabs
  (`platform/gestures/useHorizontalSwipe`): the screen follows the finger and fades a little;
  past a third of the width or on a flick it keeps going at the thrown speed and fades out, and
  only then does the tab change, the next screen gliding in from the other side (`swipe-in-*`, no
  overshoot); short of that it eases back. The thrown screen waits faded out until the layout
  effect of the new route resets it (`settleSwipe`), so nothing flashes. The
  current tab's icon takes the accent colour under a short accent line that slides from tab to tab
  (no pill behind the icon); a screen under a tab (`/players/…`) lights that tab, and a screen that
  is no tab (the rules) lights none. **Back** (Android's
  button or gesture) follows a short history: the board is home and any other tab sits right above
  it (leaving the board pushes, moving among the others replaces; `features/session/tabMove`), so
  back from a tab returns to the board and back from the board leaves the app. Everything that leads
  to a tab goes through `useTabNavigate`, never a plain `navigate`. An open `Dialog` pushes an entry
  of its own (`ui/backLayers`), so back closes the top dialog first and the screen stays; a dialog
  closed in the app takes its entry back off. Escape, too, reaches only the top dialog
  (`ui/openDialogs` keeps the open ones in order). A page with a back arrow (`ui/BackHeading`) steps back
  when its opener passed `state.from`. **Cards open actions, actions open screens.** No card has
  an edit pencil: a tap on a player, task, reward or poll opens an `ui/ActionSheet` (the card in
  full, a line on why something can't be done, then a `MenuRow` per action the viewer's role and
  the game allow), and each action, like creating and editing, is a screen of its own under its
  tab (`ui/SubScreen`: a `BackHeading` over a narrow column), opened with
  `session/useOpenScreen`, which records `state.from` and takes the sheet's history entry, so back
  returns to the list, not the sheet. Tapping the tab a screen was opened from steps back too
  (`planTabMove`'s `openedFrom`), and going back restores the list's scroll (`AppLayout`). A
  screen finishes with `ui/useGoBack`. Organizer screens send anyone else back to their list and
  load lazily from the admin chunk. The **entry screen**
  (`features/turnus-entry`, `/enter`) has no tab bar: a header with the app name left (a long press
  on it opens "Správa aplikace", `/owner`, `features/owner`) and the version and © right, then
  sections like the board's, "Skupiny" (the groups to join) and "Aplikace" (language, rules,
  installing, "Správa aplikace" for the owner, "O aplikaci"). Both menus share
  `features/app-menu/AppMenuRows`, so the owner finds the page on the profile too; the entry gate
  lets a member through to `/owner`. An invite link, `/enter?group=<slug>&invite=<code>`
  (`features/turnus-entry/inviteLink`), opens that group's join dialog with the code filled in,
  hidden groups and devices already in a group included. The rules (`features/rules`, `/enter/rules` or `/rules`) and
  "O aplikaci" (`/enter/about`, what the app does as inner cards, then the contact) are pages of
  their own, headed by `ui/BackHeading`: a back arrow to where they were opened from. Each
  screen is built from `ui/Section` blocks:
  the heading and its links ("Zobrazit více", "Nová anketa") above the card, never inside it. The
  **board** (`features/board`): "Čeká na tebe", "Současné kolo" (two tiles one above the other,
  "Současné kategorie" and "Příští kategorie", the categories open for each round, each leading to
  the task list for that round, plus the admin's "Kategorie" and "Vyhodnotit kolo" from
  the lazy admin chunk), the polls, "Kdo co dělá" (tasks
  with their players, those without a task last) and "Kdo co získal" (the last evaluation's
  purchases with their targets). The **players** tab is the roster; "+" opens "Nový hráč"
  (`/players/new`). A tap on a player offers (`features/players/playerActions`, in this order)
  "Přihlásit se k postavě" (an approved character not this device's), and for an organizer
  "Přidat nebo odebrat mince", "Historie mincí" (also for the own character and, with public
  profiles, for everyone), "Upravit postavu" (the name) and, for an approved character, "Přístup k
  postavě" (PIN, devices), each at `/players/:playerId/{claim,coins,history,rename,access}`. A
  **task** offers "Vzít na probíhající kolo" (or "Přepnout na tenhle úkol", or "Vzít ve dvojici"
  with the partner picked on the screen), "Rezervovat na příští kolo", "Zrušit rezervaci" and the
  organizer's "Upravit úkol" (`/tasks/:taskId/{take,reserve,cancel,edit}`); a **reward**
  "Přihodit" or "Změnit přihoz" (the screen also withdraws) and "Upravit odměnu"
  (`/rewards/:rewardId/{bid,edit}`); a **poll** its detail and the organizer's editing. The coin
  screens (`CoinAdjustFields`, `coinForm`) take the sign from a minus and a plus before the amount
  and only a positive whole number in the field, require a written reason (no preset amounts or
  reasons), preview the floored balance and name the change on the button ("Přidat 50 mincí");
  offline they say so and wait. The **profile**: the player
  card (task and rewards won, a current-round pair invite, the next round's reservation or the
  pair invite holding it, bids, the count of punishment bids aiming at the player), the stats, the
  history (a preview of the last three, the rest behind "Zobrazit více"), "Postava" (devices,
  "Změnit PIN" at `/profile/pin`, disconnect this device), "Aplikace a skupina" (language, the
  rules at `/rules` inside the shell, installing, leaving the group) and for admins "Organizátor", a
  screen each under `/profile/`: "Import z tabulky", "Nastavení skupiny", "Mince více hráčům"
  (`BulkCoinsScreen`: the approved players as `ChoicePills` with "Vybrat všechny" and "Zrušit
  výběr", then the same coin fields), "Organizátoři" and "Pozvat organizátora" (panels from
  `features/organizers`, which the owner's page shows in dialogs), "Změnit kód skupiny", then
  leaving admin. Round numbers stay out of the UI where they can ("Výsledky minulého kola"); the
  history keeps them.
- **Čeká na tebe** (`features/inbox`, on the board): the last round's results until accepted, the
  pair invites waiting on the player's answer (`InviteCard`), then the reminders: no task, or no
  reservation, while that round has a category open, each with the reason when the partner turned
  the invite down or a pair notice from the DB says the pair ended (`reasonFor` in
  `useInboxModel`; a reservation the partner declined counts as none), the open polls the
  character has not voted in, and for admins the characters awaiting approval. Every reminder can
  be hidden ("Skrýt"), keyed by its round, poll, people or reason so a new one shows again
  (`kwest.inbox.hidden.*`, pruned to what is live). A poll reminder opens that poll
  (`PollsProvider.openPoll`); one that leads to the task list first sets its filters to that
  round's tasks in every category (`focusTaskList`, through `setPersistentValue`, which a mounted
  `usePersistentState` follows). With nothing left the section is gone; the board's tab icon
  counts it (`InboxProvider.count`). A new waiting invite pops up once (`InvitePopup`), only after
  the round results had their turn and never over another dialog (`kwest.inbox.popped.*`). What
  the old bell's inbox also listed lives elsewhere now: open categories on the board, coin
  adjustments in the history, the punishment count and the player's other invites on the profile
  card, ended polls under "Starší ankety". While the round is locked the cards hide their actions
  and say why.
- **Polls (`features/polls`).** The polls sit on the **Nástěnka** (en Board, de Pinnwand), under
  the round card. An admin creates one from the polls' heading ("Nová anketa"): a question, an optional description, 2 to 10 options
  (`MAX_POLL_OPTIONS`, also hard-wired in the rules), single or multiple choice, anonymous or public,
  an optional deadline. While it runs the admin may edit it (options, choice type and anonymity only
  until the first vote) or end it by hand (`closedAt`); a finished poll never reopens
  (`validatePollDraft`), and deleting it deletes its votes. Data: `polls/{p}`, the ballots
  `polls/{p}/ballots/{autoId}` (`choices` as option positions, plus `playerId` only in a public
  poll) and a marker `polls/{p}/voters/{playerId}` holding the character's `ballotId`, readable only
  by that character's devices, not even by admins, so an anonymous ballot can't be traced back. The
  rules create ballot and marker in one commit (`getAfter`/`existsAfter`), let a vote change only
  through the marker, check the deadline against `request.time`, and show the ballots to admins,
  to whoever voted, and to everyone once the poll is over: results after your own vote. Counts are
  tallied on the client (`domain/poll.tallyPoll`), no counter doc. A character votes, not a device,
  and may change the vote while the poll runs; `dayLocked` doesn't block polls and nothing moves
  coins. The open polls share one scroll-snap row (`BoardPolls`: one at a time, the next peeking
  in, no pager), which on a phone bleeds to the screen's edges so a neighbour is cut by the screen,
  and starts on the first poll the player hasn't voted in. Each is a `PollSummary` card of one
  height (the row stretches them to the tallest; long text is clamped): question, kind (a chip
  for single or multiple answers), deadline, the own vote or that it is missing. A tap offers
  "Zobrazit detail" (`/board/polls/:pollId`, the full `PollCard`: vote, results with the own
  choice ticked, change of vote; a reminder opens it too) and the organizer's "Upravit anketu".
  Finished polls wait on the "Starší ankety" screen (`/board/polls/history`), opening the same
  way. The poll clock (`usePollClock`)
  jumps at the next deadline and on returning to the foreground instead of ticking.
- **Rules on the entry screen and in the profile.** The rules (`features/rules`) open from the
  entry screen's menu at `/enter/rules`; in a group the same screen opens from the profile at
  `/rules`, inside the shell with no tab lit. The text is generic and never shows a group's own settings. Each rule is one line; a
  rule with more to say opens a dialog, and a detail links to related rules (`RULE_LINKS`).
- **Inactive catalog items stay visible to admins.** Players see only active tasks and rewards; an
  admin also sees the inactive ones, greyed out (`ListCard muted`) with a "Neaktivní" chip and
  sorted last, so a tap on one can still edit it and switch it back on. The TSV re-import never touches `active`.

## Platform & build notes

- **PWA:** `vite-plugin-pwa` (generateSW/Workbox, `registerType: 'autoUpdate'`) precaches the
  app shell + serves an installable manifest (standalone, portrait). Icons are a designed brand
  mark committed directly under `public/` (no build-time rasterization) — re-export from
  IconKitchen and drop the files in to update. SW registration only runs on a real
  browser/HTTPS; the sandboxed in-app preview browser blocks it.
- **Install prompt / add to home screen:** a dismissible `InstallBanner` on the entry screen
  (`EntryHomeScreen`) and a "Nainstalovat aplikaci" row in both app menus (`AppMenuRows`), both hidden once running standalone (`display-mode: standalone` + iOS
  `navigator.standalone`; iPadOS-as-Mac disambiguated by touch points). Chrome/Chromium's
  `beforeinstallprompt` is captured at module load by a React-free store
  (`platform/install/beforeInstallPrompt`), so it survives firing before React mounts; Chrome no
  longer auto-prompts, so the Install button replays that captured event to raise the real OS
  dialog. iOS has no such event — there the button opens `InstallInstructionsDialog`, a
  platform-aware how-to (Safari Share → Add to Home Screen, with a warning when opened outside
  Safari, and a browser-menu fallback for Android/desktop). The empty `theme_color` (below) makes
  vite-plugin-pwa warn the app "will not be able to be installed" — a false alarm: Chrome ignores
  an invalid `theme_color`, and the manifest still carries every field install actually needs
  (name, `start_url`, `standalone`, 192/512 + maskable icons, SW with a fetch handler).
- **Android status bar:** manifest `theme_color: ''` (empty) so an installed WebAPK falls back
  to the **system-themed** bar. A WebAPK freezes `theme_color` at install time and ignores
  runtime `<meta theme-color>` changes, so a fixed colour can't be darkened for dark mode;
  changing this needs a reinstall / WebAPK refetch. (`display: standalone` can't do a
  transparent status bar on Android — that's an iOS-only feature.)
- **iOS top blur:** since iOS 26 WebKit blurs whatever sits under the status bar of an installed
  web app (its "scroll pocket"), which smeared whatever sat at the top. An opaque
  `position: fixed` strip at the very top (`ui/StatusBarCap`, in the page's colour) turns it off. WebKit hit-tests that strip, so it must stay opaque and must not get
  `pointer-events: none`. It is a WebKit heuristic: recheck after a major iOS update.
- **iOS input-zoom fix:** a `@media (pointer: coarse)` rule pins form controls to 16px
  `!important` so focusing a `text-sm` field no longer zooms the page.
- **Dark mode** swaps the CSS token values under `@media (prefers-color-scheme: dark)` in
  `index.css` (everything reads tokens, so it just works); palette is a cool grey. A themed
  `.select-caret` replaces the native `<select>` arrow (which stayed invisible on iOS dark).
- **App version** is a build timestamp: `vite.config.ts` computes `YYYY.MM.DD.HHmm` at
  config-eval and injects it as the `__APP_VERSION__` global (declared in
  `src/vite-env.d.ts`), shown in the entry screen's header and at the end of the profile — a quick
  "which build am I running" check.
- **Layout:** the shell is one viewport tall (`h-full`) with only `main` scrolling
  (`overflow-y-auto`). The tab bar floats over the bottom of the scrolling area, absolute inside a
  box that never scrolls (never `position: fixed` or sticky, which ride the iOS rubber-band),
  partly inside the home-indicator inset (`.nav-float`); `main` pads its end (`.pb-nav`) so the
  last content scrolls out from under it. It rises in on entering a group and drops away on
  leaving (`bottom-nav-in`/`-out`). `ui/ScrollFade` blurs and fades what leaves the screen, at the
  top once a screen is scrolled and at the bottom (over Android's system bar or the home
  indicator) while more is below; a passive scroll listener and a ResizeObserver flip one
  attribute, no re-render. Both shells have both. On a wider screen the tab bar stays `max-w-md`
  in the middle, the content sits in a
  centred `max-w-6xl` column,
  card lists flow into a `CardGrid` (two columns from `md`, three from `xl`), and the board, Profil
  and the rules split into two columns. Phones are unchanged.
- **Corners:** one radius family, taken from the tab bar. Every outer surface (card, dialog, the
  bar) is `rounded-card` (1.75rem, a token in `tailwind.config.ts`); a card inside a card is
  `rounded-xl`, the outer radius minus the padding, so the corners run parallel, and a list of rows
  inside a card or dialog (the action sheet's actions, the organizers) sits on the darker
  `bg-surface` so it never melts into the card; controls (buttons, fields, selects, chips, pills)
  are capsules (`rounded-full`); a textarea is `rounded-2xl`. An icon button holds an SVG `Icon`,
  never a text glyph like "+" (iOS fonts set it below the centre).
- **Cards and pickers:** task and reward cards share one layout. A task's difficulty is a
  `DifficultyBar` along the card's right edge, in its padding, filled from the bottom (the user's
  pick over dots centred in the title row, which pushed the title aside). Picking players, a pair
  partner or punishment targets, uses `ui/ChoicePills`, the look of the rules' section shortcuts.
  In the task dialog a button that costs a partner their pair takes the `warning` colour, with the
  note that says so right under it.
- **Admin chunk** is hardened: the board's round actions and the profile's organizer list load
  lazily through `platform/lazyWithRetry`, which retries the import a few times (a rejected
  `React.lazy` is cached forever), under a recoverable `AppErrorBoundary`.
- **Subscription race:** per-turnus listeners can attach before the just-joined `members/{uid}`
  is visible to rules → permission-denied, which Firestore never retries. Subscriptions are
  gated on confirmed membership and wrapped in `withRetry` for transient denials.

## Not yet built (backlog)

Planned rework, confirmed with the user, not yet scheduled.

1. **Organizer manual.** The player rules shipped (the rules screen and the generated wiki page).
   A manual for organizers (invites, categories, evaluation, settings, the hidden admin unlock)
   and for the app owner (founding and opening a group) is still to write.
2. **Secret achievements.** Hidden achievements earned by in-app actions, with a turnus setting
   "achievements are public" (default OFF). Obscure name + emoji + configurable coin award.
   Design the concrete list (what is technically detectable) before implementing. They would
   slot into the public-profile views.
3. **Challenges (Výzvy).** A planned new section; once it exists, public profiles extend to it.
   Not designed yet.
