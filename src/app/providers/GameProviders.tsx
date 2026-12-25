import { Outlet } from 'react-router-dom';

import { InboxProvider } from '../../features/inbox';
import { PollsProvider } from '../../features/polls';
import { RoundResultsProvider } from '../../features/rounds';
import {
  CatalogProvider,
  PlayersProvider,
  ProposalsProvider,
  PurchasesProvider,
  ReservationProvider,
  TurnusProvider,
} from '../../features/session';
import { TermsGate } from '../guards/TermsGate';

/**
 * Turnus-scoped live-data listeners, mounted once for the whole game shell (spec 15.7). The
 * proposals feed the task and reward lists and the inbox, the polls the board and the inbox. The round results and the inbox sit innermost: they read the turnus,
 * the player and their invites, and pop up over any tab, the results first.
 */
export function GameProviders() {
  return (
    <TurnusProvider>
      <PlayersProvider>
        <TermsGate>
          <CatalogProvider>
            <ReservationProvider>
              <PurchasesProvider>
                <ProposalsProvider>
                  <PollsProvider>
                    <RoundResultsProvider>
                      <InboxProvider>
                        <Outlet />
                      </InboxProvider>
                    </RoundResultsProvider>
                  </PollsProvider>
                </ProposalsProvider>
              </PurchasesProvider>
            </ReservationProvider>
          </CatalogProvider>
        </TermsGate>
      </PlayersProvider>
    </TurnusProvider>
  );
}
