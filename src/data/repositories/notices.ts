import { type Firestore, query, where } from 'firebase/firestore';

import { playerNoticesCol } from '../paths';
import { type NoticeDoc, parseNotice } from '../schemas/notice';
import { subscribeQuery, type Subscription } from '../subscriptions';

/**
 * The notices in a player's inbox from round `sinceDay` on (spec 7), unordered. Rules expose them to
 * the character's owner and admins only.
 */
export const subscribeMyNotices = (
  db: Firestore,
  t: string,
  playerId: string,
  sinceDay: number,
  onState: (state: Subscription<readonly NoticeDoc[]>) => void,
): (() => void) =>
  subscribeQuery(
    query(playerNoticesCol(db, t, playerId), where('day', '>=', sinceDay)),
    parseNotice,
    onState,
  );
