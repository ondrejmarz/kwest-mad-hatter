import { useEffect, useState } from 'react';

import { db } from '../../data/firebase';
import { subscribeIsOwner } from '../../data/repositories/organizers';

import { useSession } from './SessionProvider';

/**
 * Whether this device's account is the app owner (spec 2): `true` or `false` once known, `null`
 * while it loads. Live, so the owner's page and the entry screen's row appear as soon as the
 * `owners/{uid}` doc is created in the console, and go when the account changes.
 */
export function useIsOwner(): boolean | null {
  const { uid } = useSession();
  const [state, setState] = useState<{ uid: string; isOwner: boolean } | null>(null);

  useEffect(() => {
    if (uid === null) return undefined;
    return subscribeIsOwner(db, uid, (next) => {
      if (next.status === 'ready') setState({ uid, isOwner: next.data });
      else if (next.status === 'error') setState({ uid, isOwner: false });
    });
  }, [uid]);

  // A value read for another account never counts.
  return state !== null && state.uid === uid ? state.isOwner : null;
}
