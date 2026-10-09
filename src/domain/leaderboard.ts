import type { PlayerId } from './ids';

/**
 * Stat leaderboards for public profiles (spec 9.1). Pure ranking over plain numbers: the caller
 * derives each player's value (`derivePlayerStats`) and decides how many places to show.
 */

/** One player's value in the stat being ranked. */
export interface LeaderboardScore {
  readonly playerId: PlayerId;
  readonly value: number;
}

/** A ranked score. `rank` is the 1-based place, shared by equal values (1, 1, 3). */
export interface LeaderboardRow extends LeaderboardScore {
  readonly rank: number;
}

export interface Leaderboard {
  /** The best places, highest value first. */
  readonly top: readonly LeaderboardRow[];
  /**
   * The viewer's own row when they fall outside the top. It takes the last slot, so the board
   * keeps its size, and it carries the viewer's real place.
   */
  readonly viewer: LeaderboardRow | null;
}

/**
 * Rank one stat, highest first, cut to `size` rows. Equal values share a place and keep the order
 * they came in, so pass the scores sorted by name. A viewer outside the top replaces its last row,
 * so a player always sees where they stand; with no character (`viewerId` null) it is just the top.
 */
export function rankLeaderboard(
  scores: readonly LeaderboardScore[],
  viewerId: PlayerId | null,
  size: number,
): Leaderboard {
  // `sort` is stable, so ties stay in the caller's order. A place is one more than the number of
  // strictly better scores, which is what makes equal values share it.
  const rows = [...scores]
    .sort((a, b) => b.value - a.value)
    .map((score, _index, sorted) => ({
      ...score,
      rank: 1 + sorted.filter((other) => other.value > score.value).length,
    }));
  const viewer = rows.find((row) => row.playerId === viewerId);
  if (viewer === undefined || rows.indexOf(viewer) < size) {
    return { top: rows.slice(0, size), viewer: null };
  }
  return { top: rows.slice(0, size - 1), viewer };
}
