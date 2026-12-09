import { err, ok, type Result } from '../lib/result';

import type { DomainError } from './errors';
import type { PlayerId, PollId } from './ids';

/**
 * Polls on the board. The organizer asks a question with a few options, single or
 * multiple choice, anonymous or not, open until a deadline or until closed by hand. A character
 * votes once and may change the vote while the poll runs. Nothing here moves coins.
 *
 * Times are plain millis and `now` is always an input: the deadline is enforced by the rules against
 * the server's clock, the domain only mirrors it for the UI.
 */
export interface Poll {
  readonly id: PollId;
  readonly title: string;
  readonly description: string;
  /** The answers, in the order shown. A vote names them by their position. */
  readonly options: readonly string[];
  readonly multiple: boolean;
  /** Ballots carry no name, so only the counts are known. */
  readonly anonymous: boolean;
  readonly deadline: number | null;
  readonly closedAt: number | null;
  readonly createdAt: number;
}

/** One character's vote: the chosen option positions, and who cast it unless the poll is anonymous. */
export interface Ballot {
  readonly choices: readonly number[];
  readonly playerId: PlayerId | null;
}

/** What the organizer fills in to create or edit a poll. */
export interface PollDraft {
  readonly title: string;
  readonly description: string;
  readonly options: readonly string[];
  readonly multiple: boolean;
  readonly anonymous: boolean;
  readonly deadline: number | null;
}

export const MIN_POLL_OPTIONS = 2;
/** Also hard-wired in the rules, which check a vote's positions against the first N of 0..9. */
export const MAX_POLL_OPTIONS = 10;

/** Open until closed by hand or until the deadline passes, whichever comes first. */
export function isPollOpen(poll: Poll, now: number): boolean {
  return poll.closedAt === null && (poll.deadline === null || now < poll.deadline);
}

/** When a finished poll ended: closed by hand, or its deadline. Null while it still runs. */
export function pollEndedAt(poll: Poll, now: number): number | null {
  if (isPollOpen(poll, now)) return null;
  if (poll.closedAt !== null && (poll.deadline === null || poll.closedAt < poll.deadline)) {
    return poll.closedAt;
  }
  return poll.deadline;
}

/**
 * A draft cleaned up and checked: the text trimmed, blank option rows dropped, then a title, two to
 * ten distinct options (case aside) and a deadline still ahead. A finished poll keeps its deadline,
 * so it never opens again. Editing a poll someone already voted in keeps its options, choice type
 * and anonymity, since the ballots refer to them.
 */
export function validatePollDraft(
  draft: PollDraft,
  now: number,
  existing: { readonly poll: Poll; readonly hasVotes: boolean } | null = null,
): Result<PollDraft, DomainError> {
  const title = draft.title.trim();
  if (title === '') return err({ code: 'POLL_TITLE_REQUIRED' });
  const options = draft.options.map((option) => option.trim()).filter((option) => option !== '');
  if (options.length < MIN_POLL_OPTIONS) {
    return err({ code: 'POLL_TOO_FEW_OPTIONS', min: MIN_POLL_OPTIONS });
  }
  if (options.length > MAX_POLL_OPTIONS) {
    return err({ code: 'POLL_TOO_MANY_OPTIONS', max: MAX_POLL_OPTIONS });
  }
  const seen = new Set<string>();
  for (const option of options) {
    const key = option.toLocaleLowerCase();
    if (seen.has(key)) return err({ code: 'POLL_DUPLICATE_OPTION', option });
    seen.add(key);
  }
  const unchangedDeadline = existing !== null && existing.poll.deadline === draft.deadline;
  // A finished poll stays finished: a new deadline must not open it again.
  if (existing !== null && !isPollOpen(existing.poll, now) && !unchangedDeadline) {
    return err({ code: 'POLL_CLOSED' });
  }
  if (draft.deadline !== null && draft.deadline <= now && !unchangedDeadline) {
    return err({ code: 'POLL_DEADLINE_PAST' });
  }
  const cleaned: PollDraft = { ...draft, title, description: draft.description.trim(), options };
  if (existing?.hasVotes === true) {
    const { poll } = existing;
    const sameOptions =
      poll.options.length === options.length &&
      poll.options.every((option, index) => option === options[index]);
    if (!sameOptions || poll.multiple !== draft.multiple || poll.anonymous !== draft.anonymous) {
      return err({ code: 'POLL_HAS_VOTES' });
    }
  }
  return ok(cleaned);
}

/**
 * A vote checked against its poll: the poll still open, at least one option, exactly one when only
 * one may be chosen, and only options that exist. Comes back sorted, each option once.
 */
export function validateChoices(
  poll: Poll,
  choices: readonly number[],
  now: number,
): Result<readonly number[], DomainError> {
  if (!isPollOpen(poll, now)) return err({ code: 'POLL_CLOSED' });
  const unique = [...new Set(choices)].sort((a, b) => a - b);
  if (unique.length === 0) return err({ code: 'POLL_CHOICE_REQUIRED' });
  if (!poll.multiple && unique.length > 1) return err({ code: 'POLL_SINGLE_CHOICE' });
  if (
    unique.some(
      (choice) => !Number.isInteger(choice) || choice < 0 || choice >= poll.options.length,
    )
  ) {
    return err({ code: 'POLL_INVALID_CHOICE' });
  }
  return ok(unique);
}

/** The count per option, how many voted, and for a public poll who chose each option. */
export interface PollTally {
  readonly counts: readonly number[];
  readonly voters: number;
  /** Per option, the voters who chose it; empty lists for an anonymous poll. */
  readonly voterIds: readonly (readonly PlayerId[])[];
}

/** Counts the ballots, ignoring any choice outside the poll's options. */
export function tallyPoll(poll: Poll, ballots: readonly Ballot[]): PollTally {
  const rows = poll.options.map(() => ({ count: 0, voterIds: [] as PlayerId[] }));
  for (const ballot of ballots) {
    for (const choice of new Set(ballot.choices)) {
      const row = rows[choice];
      if (row === undefined) continue;
      row.count += 1;
      if (!poll.anonymous && ballot.playerId !== null) row.voterIds.push(ballot.playerId);
    }
  }
  return {
    counts: rows.map((row) => row.count),
    voters: ballots.length,
    voterIds: rows.map((row) => row.voterIds),
  };
}

/**
 * Results show once the viewer has voted or the poll is over, so they never sway a vote.
 * The organizer sees them all along, to know when everyone has voted.
 */
export function resultsVisible(open: boolean, voted: boolean, isAdmin: boolean): boolean {
  return !open || voted || isAdmin;
}

/**
 * The polls split for the board: those still open, newest first, and the finished ones, the most
 * recently ended first.
 */
export function sortPolls(
  polls: readonly Poll[],
  now: number,
): { readonly open: readonly Poll[]; readonly closed: readonly Poll[] } {
  const open = polls
    .filter((poll) => isPollOpen(poll, now))
    .sort((a, b) => b.createdAt - a.createdAt);
  const closed = polls
    .flatMap((poll) => {
      const ended = pollEndedAt(poll, now);
      return ended === null ? [] : [{ poll, ended }];
    })
    .sort((a, b) => b.ended - a.ended)
    .map((entry) => entry.poll);
  return { open, closed };
}
