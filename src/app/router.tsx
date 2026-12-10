import { Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';

import { BoardScreen } from '../features/board';
import { PlayersScreen } from '../features/players';
import { ProfileScreen } from '../features/profile';
import { RewardsScreen } from '../features/rewards';
import { RulesScreen } from '../features/rules';
import { TasksScreen } from '../features/tasks';
import { AboutScreen, EntryHomeScreen, EntryLayout } from '../features/turnus-entry';
import { lazyWithRetry } from '../platform/lazyWithRetry';
import { Spinner } from '../ui/Spinner';

import { AppLayout } from './AppLayout';
import { RouteError } from './ErrorBoundary';
import { RequireTurnus } from './guards/RequireTurnus';
import { GameProviders } from './providers/GameProviders';

// The app owner's page is for one person; everyone else never loads it.
const OwnerScreen = lazyWithRetry(async () => (await import('../features/owner')).OwnerScreen);

export const router = createBrowserRouter([
  {
    // The pre-turnus shell: the group picker with its app menu, and the rules opened from it. The
    // layout itself gates — a device that already belongs to its remembered turnus is sent straight in.
    path: '/enter',
    element: <EntryLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <EntryHomeScreen /> },
      { path: 'rules', element: <RulesScreen backTo="/enter" /> },
      { path: 'about', element: <AboutScreen /> },
      // The old Kontakt tab lives on the "O aplikaci" page now.
      { path: '*', element: <Navigate to="/enter" replace /> },
    ],
  },
  {
    // "Správa aplikace" (spec 2): a page of the entry shell, behind a long press on the app's name.
    path: '/owner',
    element: <EntryLayout />,
    errorElement: <RouteError />,
    children: [
      {
        index: true,
        element: (
          <Suspense
            fallback={
              <div className="flex justify-center py-6">
                <Spinner />
              </div>
            }
          >
            <OwnerScreen />
          </Suspense>
        ),
      },
    ],
  },
  {
    element: <RequireTurnus />,
    errorElement: <RouteError />,
    children: [
      {
        // Live turnus/players listeners wrap the whole game shell.
        element: <GameProviders />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <Navigate to="/board" replace /> },
              { path: 'board', element: <BoardScreen /> },
              { path: 'tasks', element: <TasksScreen /> },
              { path: 'rewards', element: <RewardsScreen /> },
              { path: 'players', element: <PlayersScreen /> },
              // The organizer's actions sit where they are used (the round on the board, the rest
              // at the end of the profile), lazily loaded there; there is no admin route.
              { path: 'profile', element: <ProfileScreen /> },
              // The rules, reached from the profile; the same screen as the entry tab.
              { path: 'rules', element: <RulesScreen backTo="/profile" /> },
            ],
          },
        ],
      },
    ],
  },
]);
