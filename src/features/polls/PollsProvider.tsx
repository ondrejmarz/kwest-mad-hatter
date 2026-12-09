import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { db } from '../../data/firebase';
import { subscribeMyVoters, subscribePolls } from '../../data/repositories/polls';
import type { PollDoc, VoterDoc } from '../../data/schemas/poll';
import type { Subscription } from '../../data/subscriptions';
import type { PollId } from '../../domain/ids';
import { useMyPlayer, usePlayers, useSession } from '../session';

import { PollDialog } from './PollDialog';

interface PollsValue {
  readonly polls: readonly PollDoc[];
  /** The ballot each poll holds for the player's character, for the polls they voted in. */
  readonly myBallots: ReadonlyMap<PollId, string>;
  /** False until the polls and the player's own votes have loaded. */
  readonly loaded: boolean;
  /** The time the polls are judged by; it moves on whenever a deadline passes. */
  readonly now: number;
  /** Opens one poll in a dialog over whatever is on screen, the way the inbox leads to it. */
  readonly openPoll: (pollId: PollId) => void;
}

const PollsContext = createContext<PollsValue | null>(null);

const LOADING = { status: 'loading' } as const;
const NO_VOTES = { status: 'ready', data: new Map(), fromCache: false } as const;
// A timeout longer than this fires at once in every browser.
const MAX_TIMEOUT_MS = 2_147_483_647;

/**
 * The clock the polls are judged by. It does not tick: it jumps to the next deadline as it passes,
 * and catches up whenever the app comes back to the foreground (a phone in a pocket throttles
 * timers), so a poll closes on screen when it closes on the server.
 */
function usePollClock(polls: readonly PollDoc[]): number {
  const [now, setNow] = useState(() => Date.now());
  const next = polls
    .map((poll) => poll.deadline)
    .filter((deadline): deadline is number => deadline !== null && deadline > now)
    .reduce<number | null>((soonest, deadline) => Math.min(soonest ?? deadline, deadline), null);
  useEffect(() => {
    if (next === null) return undefined;
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.min(next - now + 50, MAX_TIMEOUT_MS),
    );
    return () => window.clearTimeout(timer);
  }, [next, now]);
  useEffect(() => {
    const refresh = (): void => {
      if (document.visibilityState === 'visible') setNow(Date.now());
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);
  return now;
}

/**
 * The turnus's polls for the whole game shell: the board shows them, the inbox reminds of
 * the open ones the player has not voted in. The player's own markers say which polls they voted in;
 * nobody else can read them.
 */
export function PollsProvider({ children }: { children: ReactNode }) {
  const { turnus } = useSession();
  const myPlayer = useMyPlayer();
  const playersReady = usePlayers().status === 'ready';
  const turnusId = turnus?.id ?? null;
  const myPlayerId = myPlayer?.status === 'approved' ? myPlayer.id : null;

  const [pollsState, setPollsState] = useState<Subscription<readonly PollDoc[]>>(LOADING);
  useEffect(() => {
    if (turnusId === null) return undefined;
    return subscribePolls(db, turnusId, setPollsState);
  }, [turnusId]);
  const polls = useMemo(() => (pollsState.status === 'ready' ? pollsState.data : []), [pollsState]);

  // One listener per poll; the key changes only when a poll comes or goes.
  const pollIdsKey = polls
    .map((poll) => poll.id)
    .sort()
    .join(',');
  // Tagged with the character they belong to, so a character just claimed (or still loading) never
  // reads as having voted nowhere.
  const [voters, setVoters] = useState<{
    readonly playerId: string | null;
    readonly state: Subscription<ReadonlyMap<string, VoterDoc | null>>;
  }>({ playerId: null, state: LOADING });
  useEffect(() => {
    if (turnusId === null || myPlayerId === null) {
      setVoters({ playerId: null, state: NO_VOTES });
      return undefined;
    }
    const pollIds = pollIdsKey === '' ? [] : pollIdsKey.split(',');
    return subscribeMyVoters(db, turnusId, pollIds, myPlayerId, (state) =>
      setVoters({ playerId: myPlayerId, state }),
    );
  }, [turnusId, myPlayerId, pollIdsKey]);
  const votersState = voters.playerId === myPlayerId ? voters.state : LOADING;

  const myBallots = useMemo(() => {
    const ballots = new Map<PollId, string>();
    if (votersState.status !== 'ready') return ballots;
    for (const poll of polls) {
      const voter = votersState.data.get(poll.id);
      if (voter) ballots.set(poll.id, voter.ballotId);
    }
    return ballots;
  }, [polls, votersState]);

  const now = usePollClock(polls);
  const [openId, setOpenId] = useState<PollId | null>(null);
  const openPoll = useCallback((pollId: PollId) => setOpenId(pollId), []);
  const opened = openId !== null ? (polls.find((poll) => poll.id === openId) ?? null) : null;
  // A poll deleted while open just closes.
  if (openId !== null && opened === null && pollsState.status === 'ready') setOpenId(null);

  const loaded = pollsState.status === 'ready' && playersReady && votersState.status === 'ready';
  const value = useMemo<PollsValue>(
    () => ({ polls, myBallots, loaded, now, openPoll }),
    [polls, myBallots, loaded, now, openPoll],
  );

  return (
    <PollsContext.Provider value={value}>
      {children}
      {opened !== null && <PollDialog poll={opened} onClose={() => setOpenId(null)} />}
    </PollsContext.Provider>
  );
}

export function usePolls(): PollsValue {
  const context = useContext(PollsContext);
  if (!context) {
    throw new Error('usePolls must be used within a PollsProvider');
  }
  return context;
}
