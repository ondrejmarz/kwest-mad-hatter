import { WaitingSection } from '../inbox';
import { BoardPolls } from '../polls';

import { CurrentRoundSection } from './CurrentRoundSection';
import { WhoDoesWhat } from './WhoDoesWhat';
import { WhoWonWhat } from './WhoWonWhat';

/**
 * The board, the first tab (spec 9.1): what waits on the player, the running round and the next
 * one, the polls, who does what and who won what. On a phone one column in that order; from a
 * tablet up the people go in a second column (the column wrappers dissolve on a phone).
 */
export function BoardScreen() {
  return (
    <div className="flex flex-col gap-6 md:grid md:grid-cols-2 md:items-start">
      <div className="contents md:flex md:flex-col md:gap-6">
        <WaitingSection />
        <CurrentRoundSection />
        <BoardPolls />
      </div>
      <div className="contents md:flex md:flex-col md:gap-6">
        <WhoDoesWhat />
        <WhoWonWhat />
      </div>
    </div>
  );
}
