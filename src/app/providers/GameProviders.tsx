import { Outlet } from 'react-router-dom';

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
 * results sit innermost: they read the turnus and the player, and pop up over any tab.
 */
export function GameProviders() {
  return (
    <TurnusProvider>
      <PlayersProvider>
        <CatalogProvider>
          <ReservationProvider>
            <PurchasesProvider>
              <RoundResultsProvider>
                <Outlet />
              </RoundResultsProvider>
            </PurchasesProvider>
          </ReservationProvider>
        </CatalogProvider>
      </PlayersProvider>
    </TurnusProvider>
  );
}
