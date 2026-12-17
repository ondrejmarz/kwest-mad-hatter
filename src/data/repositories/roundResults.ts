import type { Firestore } from 'firebase/firestore';

import { playerRoundResultDoc } from '../paths';
import { parseRoundResult, type RoundResultDoc } from '../schemas/roundResult';
import { subscribeDoc, type Subscription } from '../subscriptions';

/**
 * A player's account of one evaluated round (spec 6), read straight by its id; null until that
 * round is evaluated. Rules expose it to the character's owner and admins only.
 */
export const subscribeRoundResult = (
  db: Firestore,
  t: string,
  playerId: string,
  day: number,
  onState: (state: Subscription<RoundResultDoc | null>) => void,
): (() => void) =>
  subscribeDoc(playerRoundResultDoc(db, t, playerId, day), parseRoundResult, onState);
