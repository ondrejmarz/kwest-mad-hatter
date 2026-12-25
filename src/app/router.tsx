import { type ReactNode, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';

import { BoardScreen } from '../features/board';
import { ClaimPlayerScreen, CreatePlayerScreen, PlayersScreen } from '../features/players';
import { PollDetailScreen, PollEditorScreen, PollHistoryScreen } from '../features/polls';
import {
  ChangePinScreen,
  HistoryScreen,
  PlayerHistoryScreen,
  ProfileScreen,
  StatsScreen,
} from '../features/profile';
import { ProposeScreen } from '../features/proposals';
import { RewardBidScreen, RewardEditScreen, RewardsScreen } from '../features/rewards';
import { RoundResultScreen } from '../features/rounds';
import { RulesScreen } from '../features/rules';
import {
  TaskCancelScreen,
  TaskEditScreen,
  TaskReserveScreen,
  TasksScreen,
  TaskTakeScreen,
} from '../features/tasks';
import { AboutScreen, EntryHomeScreen, EntryLayout } from '../features/turnus-entry';
import { lazyWithRetry } from '../platform/lazyWithRetry';
import { Spinner } from '../ui/Spinner';

import { AppLayout } from './AppLayout';
import { RouteError } from './ErrorBoundary';
import { RequireTurnus } from './guards/RequireTurnus';
import { GameProviders } from './providers/GameProviders';

// The app owner's pages are for one person; everyone else never loads them.
const OwnerScreen = lazyWithRetry(async () => (await import('../features/owner')).OwnerScreen);
const NewGroupScreen = lazyWithRetry(
  async () => (await import('../features/owner')).NewGroupScreen,
);
const FinishGroupScreen = lazyWithRetry(
  async () => (await import('../features/owner')).FinishGroupScreen,
);
const LibraryListScreen = lazyWithRetry(
  async () => (await import('../features/owner')).LibraryListScreen,
);
const LibraryItemEditScreen = lazyWithRetry(
  async () => (await import('../features/owner')).LibraryItemEditScreen,
);
const GroupOrganizersScreen = lazyWithRetry(
  async () => (await import('../features/owner')).GroupOrganizersScreen,
);
const GroupInviteScreen = lazyWithRetry(
  async () => (await import('../features/owner')).GroupInviteScreen,
);
const GroupAdminCodeScreen = lazyWithRetry(
  async () => (await import('../features/owner')).GroupAdminCodeScreen,
);
const LibraryImportScreen = lazyWithRetry(
  async () => (await import('../features/owner')).LibraryImportScreen,
);
// The organizer's screens come with the admin chunk, which players never load.
const PlayerCoinsScreen = lazyWithRetry(
  async () => (await import('../features/admin')).PlayerCoinsScreen,
);
const PlayerRenameScreen = lazyWithRetry(
  async () => (await import('../features/admin')).PlayerRenameScreen,
);
const PlayerAccessScreen = lazyWithRetry(
  async () => (await import('../features/admin')).PlayerAccessScreen,
);
const BulkCoinsScreen = lazyWithRetry(
  async () => (await import('../features/admin')).BulkCoinsScreen,
);
const RoundCategoriesScreen = lazyWithRetry(
  async () => (await import('../features/admin')).RoundCategoriesScreen,
);
const ImportScreen = lazyWithRetry(async () => (await import('../features/admin')).ImportScreen);
const GroupSettingsScreen = lazyWithRetry(
  async () => (await import('../features/admin')).GroupSettingsScreen,
);
const OrganizersScreen = lazyWithRetry(
  async () => (await import('../features/admin')).OrganizersScreen,
);
const InviteScreen = lazyWithRetry(async () => (await import('../features/admin')).InviteScreen);
const GroupCodeScreen = lazyWithRetry(
  async () => (await import('../features/admin')).GroupCodeScreen,
);
const AddFromLibraryScreen = lazyWithRetry(
  async () => (await import('../features/admin')).AddFromLibraryScreen,
);
const LibraryUpdatesScreen = lazyWithRetry(
  async () => (await import('../features/admin')).LibraryUpdatesScreen,
);
const ApproveProposalScreen = lazyWithRetry(
  async () => (await import('../features/admin')).ApproveProposalScreen,
);
const RejectProposalScreen = lazyWithRetry(
  async () => (await import('../features/admin')).RejectProposalScreen,
);
const EvaluationScreen = lazyWithRetry(
  async () => (await import('../features/admin')).EvaluationScreen,
);
const RestoreFromLibraryScreen = lazyWithRetry(
  async () => (await import('../features/admin')).RestoreFromLibraryScreen,
);
const ProposeToLibraryScreen = lazyWithRetry(
  async () => (await import('../features/admin')).ProposeToLibraryScreen,
);
const LibraryProposalsScreen = lazyWithRetry(
  async () => (await import('../features/owner')).LibraryProposalsScreen,
);
const LibraryProposalDecideScreen = lazyWithRetry(
  async () => (await import('../features/owner')).LibraryProposalDecideScreen,
);

/** A lazily loaded screen, with a spinner while its chunk arrives. */
function Lazy({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    // The pre-turnus shell: the group picker with its app menu, and the pages opened from it. The
    // layout itself gates — a device that already belongs to its remembered turnus is sent straight in.
    path: '/enter',
    element: <EntryLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <EntryHomeScreen /> },
      { path: 'rules', element: <RulesScreen backTo="/enter" /> },
      { path: 'about', element: <AboutScreen backTo="/enter" /> },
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
          <Lazy>
            <OwnerScreen />
          </Lazy>
        ),
      },
      // Founding a group and the library (spec 4), each a page of its own.
      {
        path: 'new',
        element: (
          <Lazy>
            <NewGroupScreen />
          </Lazy>
        ),
      },
      {
        path: 'finish/:slug',
        element: (
          <Lazy>
            <FinishGroupScreen />
          </Lazy>
        ),
      },
      // A group's organizers, a new invite and its organizer code, from its sheet (spec 2).
      {
        path: 'groups/:groupId/organizers',
        element: (
          <Lazy>
            <GroupOrganizersScreen />
          </Lazy>
        ),
      },
      {
        path: 'groups/:groupId/invite',
        element: (
          <Lazy>
            <GroupInviteScreen />
          </Lazy>
        ),
      },
      {
        path: 'groups/:groupId/admin-code',
        element: (
          <Lazy>
            <GroupAdminCodeScreen />
          </Lazy>
        ),
      },
      {
        path: 'library/import',
        element: (
          <Lazy>
            <LibraryImportScreen />
          </Lazy>
        ),
      },
      ...(['tasks', 'rewards'] as const).flatMap((kind) => [
        {
          path: `library/${kind}`,
          element: (
            <Lazy>
              <LibraryListScreen kind={kind} />
            </Lazy>
          ),
        },
        {
          path: `library/${kind}/new`,
          element: (
            <Lazy>
              <LibraryItemEditScreen kind={kind} />
            </Lazy>
          ),
        },
        {
          path: `library/${kind}/:itemId`,
          element: (
            <Lazy>
              <LibraryItemEditScreen key={kind} kind={kind} />
            </Lazy>
          ),
        },
      ]),
      {
        path: 'proposals',
        element: (
          <Lazy>
            <LibraryProposalsScreen />
          </Lazy>
        ),
      },
      ...(['approve', 'reject'] as const).map((decision) => ({
        path: `proposals/:proposalId/${decision}`,
        element: (
          <Lazy>
            <LibraryProposalDecideScreen key={decision} decision={decision} />
          </Lazy>
        ),
      })),
      { path: '*', element: <Navigate to="/owner" replace /> },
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
              {
                path: 'board/categories',
                element: (
                  <Lazy>
                    <RoundCategoriesScreen />
                  </Lazy>
                ),
              },
              { path: 'board/results', element: <RoundResultScreen /> },
              {
                path: 'board/evaluation',
                element: (
                  <Lazy>
                    <EvaluationScreen />
                  </Lazy>
                ),
              },
              { path: 'board/polls/new', element: <PollEditorScreen /> },
              { path: 'board/polls/history', element: <PollHistoryScreen /> },
              { path: 'board/polls/:pollId', element: <PollDetailScreen /> },
              { path: 'board/polls/:pollId/edit', element: <PollEditorScreen /> },
              // What a tap on a card offers opens on a screen of its own under its tab, which stays
              // lit; back returns to the list. Organizer screens guard themselves and send anyone
              // else back to the list.
              { path: 'tasks', element: <TasksScreen /> },
              { path: 'tasks/new', element: <TaskEditScreen /> },
              {
                path: 'tasks/library',
                element: (
                  <Lazy>
                    <AddFromLibraryScreen kind="tasks" />
                  </Lazy>
                ),
              },
              { path: 'tasks/:taskId/edit', element: <TaskEditScreen /> },
              { path: 'tasks/:taskId/take', element: <TaskTakeScreen /> },
              { path: 'tasks/:taskId/reserve', element: <TaskReserveScreen /> },
              { path: 'tasks/:taskId/cancel', element: <TaskCancelScreen /> },
              { path: 'rewards', element: <RewardsScreen /> },
              { path: 'rewards/new', element: <RewardEditScreen /> },
              {
                path: 'rewards/library',
                element: (
                  <Lazy>
                    <AddFromLibraryScreen kind="rewards" />
                  </Lazy>
                ),
              },
              { path: 'rewards/:rewardId/edit', element: <RewardEditScreen /> },
              { path: 'rewards/:rewardId/bid', element: <RewardBidScreen /> },
              ...(['task', 'reward'] as const).flatMap((kind) => {
                const list = kind === 'task' ? 'tasks' : 'rewards';
                return [
                  { path: `${list}/propose`, element: <ProposeScreen key={kind} kind={kind} /> },
                  {
                    path: `${list}/proposals/:proposalId/approve`,
                    element: (
                      <Lazy>
                        <ApproveProposalScreen key={kind} kind={kind} />
                      </Lazy>
                    ),
                  },
                  {
                    path: `${list}/proposals/:proposalId/reject`,
                    element: (
                      <Lazy>
                        <RejectProposalScreen key={kind} kind={kind} />
                      </Lazy>
                    ),
                  },
                  {
                    path: `${list}/:itemId/restore`,
                    element: (
                      <Lazy>
                        <RestoreFromLibraryScreen key={kind} kind={kind} />
                      </Lazy>
                    ),
                  },
                  {
                    path: `${list}/:itemId/to-library`,
                    element: (
                      <Lazy>
                        <ProposeToLibraryScreen key={kind} kind={kind} />
                      </Lazy>
                    ),
                  },
                ];
              }),
              { path: 'players', element: <PlayersScreen /> },
              { path: 'players/new', element: <CreatePlayerScreen /> },
              { path: 'players/:playerId/claim', element: <ClaimPlayerScreen /> },
              { path: 'players/:playerId/history', element: <PlayerHistoryScreen /> },
              {
                path: 'players/:playerId/coins',
                element: (
                  <Lazy>
                    <PlayerCoinsScreen />
                  </Lazy>
                ),
              },
              {
                path: 'players/:playerId/rename',
                element: (
                  <Lazy>
                    <PlayerRenameScreen />
                  </Lazy>
                ),
              },
              {
                path: 'players/:playerId/access',
                element: (
                  <Lazy>
                    <PlayerAccessScreen />
                  </Lazy>
                ),
              },
              { path: 'profile', element: <ProfileScreen /> },
              { path: 'profile/pin', element: <ChangePinScreen /> },
              { path: 'profile/stats', element: <StatsScreen /> },
              { path: 'profile/history', element: <HistoryScreen /> },
              // The organizer's menu on the profile.
              {
                path: 'profile/import',
                element: (
                  <Lazy>
                    <ImportScreen />
                  </Lazy>
                ),
              },
              {
                path: 'profile/library-updates',
                element: (
                  <Lazy>
                    <LibraryUpdatesScreen />
                  </Lazy>
                ),
              },
              {
                path: 'profile/settings',
                element: (
                  <Lazy>
                    <GroupSettingsScreen />
                  </Lazy>
                ),
              },
              {
                path: 'profile/coins',
                element: (
                  <Lazy>
                    <BulkCoinsScreen />
                  </Lazy>
                ),
              },
              {
                path: 'profile/organizers',
                element: (
                  <Lazy>
                    <OrganizersScreen />
                  </Lazy>
                ),
              },
              {
                path: 'profile/invite',
                element: (
                  <Lazy>
                    <InviteScreen />
                  </Lazy>
                ),
              },
              {
                path: 'profile/group-code',
                element: (
                  <Lazy>
                    <GroupCodeScreen />
                  </Lazy>
                ),
              },
              // The rules and "O aplikaci", reached from the profile's app menu; the same screens
              // as the entry screen's. No tab lights up, and back returns to the profile.
              { path: 'rules', element: <RulesScreen backTo="/profile" /> },
              { path: 'about', element: <AboutScreen backTo="/profile" /> },
            ],
          },
        ],
      },
    ],
  },
]);
