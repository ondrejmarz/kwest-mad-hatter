import { Outlet } from 'react-router-dom';

import { InboxProvider } from '../../features/inbox';
import { RoundResultsProvider } from '../../features/rounds';
import {
  CatalogProvider,
  PlayersProvider,
  PurchasesProvider,
  ReservationProvider,
  TurnusProvider,
} from '../../features/session';

/**
 * Turnus-scoped live-data listeners, mounted once for the whole game shell (spec 15.7). The round
 * results and the inbox sit innermost: they read the turnus, the player and their invites, and pop
 * up over any tab, the results first.
 */
export function GameProviders() {
  return (
    <TurnusProvider>
      <PlayersProvider>
        <CatalogProvider>
          <ReservationProvider>
            <PurchasesProvider>
              <RoundResultsProvider>
                <InboxProvider>
                  <Outlet />
                </InboxProvider>
              </RoundResultsProvider>
            </PurchasesProvider>
          </ReservationProvider>
        </CatalogProvider>
      </PlayersProvider>
    </TurnusProvider>
  );
}
