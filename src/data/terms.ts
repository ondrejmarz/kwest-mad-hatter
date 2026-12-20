import { doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';

import { isOnline } from '../platform/connectivity/isOnline';

import { db } from './firebase';
import { playerDoc, turnusDoc } from './paths';

export function watchAcceptance(
  group: string,
  player: string,
  version: number,
  report: (accepted: boolean | null) => void,
) {
  return onSnapshot(
    doc(playerDoc(db, group, player), 'acceptances', String(version)),
    { includeMetadataChanges: true },
    (snap) => {
      if (!snap.metadata.hasPendingWrites) report(snap.exists());
    },
    () => report(null),
  );
}

export async function acceptTerms(group: string, player: string, version: number) {
  if (!isOnline()) return false;
  const receipt = doc(playerDoc(db, group, player), 'acceptances', String(version));
  return runTransaction(db, async (tx) => {
    const current = await tx.get(turnusDoc(db, group));
    if (current.data()?.termsVersion !== version || !current.data()?.terms) return false;
    if (!(await tx.get(receipt)).exists()) tx.set(receipt, { acceptedAt: serverTimestamp() });
    return true;
  });
}
