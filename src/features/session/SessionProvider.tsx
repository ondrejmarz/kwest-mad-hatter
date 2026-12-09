import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { auth, db } from '../../data/firebase';
import { subscribeMyMembership, subscribeTurnus } from '../../data/repositories/turnus';
import { type Membership, membershipStatus, type Role } from '../../data/schemas/turnus';
import {
  clearRememberedTurnus,
  readRememberedTurnus,
  type RememberedTurnus,
  writeRememberedTurnus,
} from '../../platform/session/turnus';

/**
 * The device session (spec 3): an anonymous uid, the entered turnus (remembered across
 * visits), and this device's role in it. It lives in a feature (not `app/` or `platform/`)
 * so both the app shell and other features can read it while it still imports the data layer.
 * Role comes from the `roles/{uid}` listener, checked against the turnus's membership generation:
 * `null` means "at a turnus but not a member" (needs the code), and `codeChanged` tells the device
 * it was a member until an organizer reset the group code.
 */
interface SessionValue {
  readonly uid: string | null;
  readonly turnus: RememberedTurnus | null;
  readonly role: Role | null;
  readonly roleLoading: boolean;
  readonly codeChanged: boolean;
  readonly enterTurnus: (turnus: RememberedTurnus) => void;
  readonly switchTurnus: () => void;
}

const SessionContext = createContext<SessionValue | null>(null);

interface Tagged<T> {
  readonly tag: string;
  readonly value: T;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [uid, setUid] = useState<string | null>(null);
  const [turnus, setTurnus] = useState<RememberedTurnus | null>(() => readRememberedTurnus());
  // The two live inputs of the role, each tagged with the turnus and uid it was read for, so a value
  // left over from another group or device never counts while the new one loads.
  const [membership, setMembership] = useState<Tagged<Membership | null> | null>(null);
  const [memberEpoch, setMemberEpoch] = useState<Tagged<number> | null>(null);

  // One anonymous uid per device (spec 3b).
  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      if (user) {
        setUid(user.uid);
      } else {
        void signInAnonymously(auth).catch(() => undefined);
      }
    });
  }, []);

  // Learn this device's membership in the current turnus (spec 4) and the generation it must be in.
  useEffect(() => {
    if (turnus === null || uid === null) return undefined;
    const tag = `${turnus.id}/${uid}`;
    const stopMembership = subscribeMyMembership(db, turnus.id, uid, (state) => {
      if (state.status === 'ready') setMembership({ tag, value: state.data });
      else if (state.status === 'error') setMembership({ tag, value: null });
    });
    const stopTurnus = subscribeTurnus(db, turnus.id, (state) => {
      if (state.status === 'ready') setMemberEpoch({ tag, value: state.data?.memberEpoch ?? 0 });
      else if (state.status === 'error') setMemberEpoch({ tag, value: 0 });
    });
    return () => {
      stopMembership();
      stopTurnus();
    };
  }, [uid, turnus]);

  // Booting with a remembered turnus means we WILL resolve a role, so a reload of a deep route
  // (e.g. /tasks) waits instead of bouncing to /enter while the uid and the listeners arrive.
  const tag = turnus !== null && uid !== null ? `${turnus.id}/${uid}` : null;
  const status =
    tag !== null && membership?.tag === tag && memberEpoch?.tag === tag
      ? membershipStatus(membership.value, memberEpoch.value)
      : null;
  const role: Role | null = status?.status === 'member' ? status.role : null;
  const roleLoading = turnus !== null && status === null;
  const codeChanged = status?.status === 'stale';

  const enterTurnus = useCallback((next: RememberedTurnus) => {
    writeRememberedTurnus(next);
    setTurnus(next);
  }, []);

  const switchTurnus = useCallback(() => {
    clearRememberedTurnus();
    setTurnus(null);
  }, []);

  const value = useMemo<SessionValue>(
    () => ({ uid, turnus, role, roleLoading, codeChanged, enterTurnus, switchTurnus }),
    [uid, turnus, role, roleLoading, codeChanged, enterTurnus, switchTurnus],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}
