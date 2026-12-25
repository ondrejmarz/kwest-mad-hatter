import { type Firestore } from 'firebase/firestore';

import { playerNoticesCol } from '../paths';
import { type NoticeDoc, parseNotice } from '../schemas/notice';
import { subscribeQuery, type Subscription } from '../subscriptions';

/**
 * Every notice in a player's inbox (spec 7), unordered: few, since each goes once the player is done
 * with it. Rules expose them to the character's owner and admins only.
 */
export const subscribeMyNotices = (
  db: Firestore,
  t: string,
  playerId: string,
  onState: (state: Subscription<readonly NoticeDoc[]>) => void,
): (() => void) => subscribeQuery(playerNoticesCol(db, t, playerId), parseNotice, onState);
