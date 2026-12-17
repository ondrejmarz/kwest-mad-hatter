import { useMemo, useState } from 'react';

import { copyLibraryReward, copyLibraryTask } from '../../../domain/library';
import type { Reward, Task } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { ActionSheet } from '../../../ui/ActionSheet';
import { Button } from '../../../ui/Button';
import { CardGrid } from '../../../ui/CardGrid';
import { CardLayout } from '../../../ui/CardLayout';
import { Chip } from '../../../ui/Chip';
import { CoinAmount } from '../../../ui/CoinAmount';
import { EmptyState } from '../../../ui/EmptyState';
import { Icon } from '../../../ui/Icon';
import { SubScreen } from '../../../ui/SubScreen';
import {
  type LibraryFilter,
  LibraryFilters,
  type LibraryKind,
  type LibraryListItem,
  matchesLibraryFilter,
  NO_FILTER,
  rewardListItem,
  sortLibraryItems,
  taskListItem,
  useLibrary,
} from '../../library';
import { RewardCard } from '../../rewards';
import { useOpenScreen } from '../../session';
import { TaskCard } from '../../tasks';
import { OwnerGate } from '../OwnerGate';

const BACK = '/owner';

/**
 * The library's tasks or rewards (`/owner/library/tasks`, `/owner/library/rewards`), the app owner's
 * screen (spec 4): search and filters over every item, the switched-off ones greyed out at the end.
 * A tap offers editing; "+" adds one. Each item looks as its copy will in a group.
 */
export function LibraryListScreen({ kind }: { kind: LibraryKind }) {
  return (
    <OwnerGate>
      <LibraryList kind={kind} />
    </OwnerGate>
  );
}

function LibraryList({ kind }: { kind: LibraryKind }) {
  const { t, locale } = useTranslation();
  const openScreen = useOpenScreen();
  const library = useLibrary();
  const [filter, setFilter] = useState<LibraryFilter>(NO_FILTER);
  const [actingId, setActingId] = useState<string | null>(null);

  const state = kind === 'tasks' ? library.tasks : library.rewards;
  const items = useMemo((): readonly LibraryListItem[] => {
    if (kind === 'tasks') {
      return library.tasks.status === 'ready' ? library.tasks.data.map(taskListItem) : [];
    }
    return library.rewards.status === 'ready' ? library.rewards.data.map(rewardListItem) : [];
  }, [kind, library.tasks, library.rewards]);
  // Each item as its copy will look in a group, switched off where the library has it off.
  const tasks = useMemo(
    () =>
      new Map<string, Task>(
        (kind === 'tasks' && library.tasks.status === 'ready' ? library.tasks.data : []).map(
          (source) => [source.id, { ...copyLibraryTask(source), active: source.active }] as const,
        ),
      ),
    [kind, library.tasks],
  );
  const rewards = useMemo(
    () =>
      new Map<string, Reward>(
        (kind === 'rewards' && library.rewards.status === 'ready' ? library.rewards.data : []).map(
          (source) => [source.id, { ...copyLibraryReward(source), active: source.active }] as const,
        ),
      ),
    [kind, library.rewards],
  );
  const shown = useMemo(
    () => sortLibraryItems(items, locale).filter((item) => matchesLibraryFilter(item, filter)),
    [items, locale, filter],
  );

  const acting = items.find((item) => item.id === actingId) ?? null;
  const version =
    actingId === null
      ? null
      : (tasks.get(actingId)?.sourceVersion ?? rewards.get(actingId)?.sourceVersion ?? null);

  return (
    <SubScreen
      title={t(kind === 'tasks' ? 'library.tasksTitle' : 'library.rewardsTitle')}
      backTo={BACK}
      loading={state.status === 'loading'}
      action={
        <Button
          variant="secondary"
          size="icon"
          aria-label={t(kind === 'tasks' ? 'tasks.add' : 'rewards.add')}
          onClick={() => openScreen(`/owner/library/${kind}/new`)}
        >
          <Icon name="plus" className="h-5 w-5" />
        </Button>
      }
    >
      {state.status === 'error' ? (
        <EmptyState title={t('common.somethingWrong')} description={t('common.retry')} />
      ) : (
        <>
          <LibraryFilters kind={kind} items={items} filter={filter} onChange={setFilter} />
          {shown.length === 0 ? (
            <EmptyState title={t(items.length === 0 ? 'library.empty' : 'library.noMatch')} />
          ) : (
            <CardGrid>
              {shown.map((item) => {
                const task = tasks.get(item.id);
                if (task !== undefined) {
                  return <TaskCard key={item.id} task={task} onOpen={setActingId} />;
                }
                const reward = rewards.get(item.id);
                return reward === undefined ? null : (
                  <RewardCard key={item.id} reward={reward} onOpen={setActingId} />
                );
              })}
            </CardGrid>
          )}
        </>
      )}

      {acting !== null && version !== null && (
        <ActionSheet
          ariaLabel={localize(acting.name, locale)}
          header={
            <CardLayout
              title={localize(acting.name, locale)}
              topRight={<CoinAmount amount={acting.coins} signed={kind === 'tasks'} />}
              chips={
                <>
                  {!acting.active && <Chip>{t('common.inactive')}</Chip>}
                  <Chip>{t('library.version', { version })}</Chip>
                </>
              }
              description={localize(acting.description, locale)}
              clampDescription={false}
            />
          }
          actions={[
            {
              id: 'edit',
              icon: 'pencil',
              label: t(kind === 'tasks' ? 'tasks.editTitle' : 'rewards.editTitle'),
              onSelect: () => openScreen(`/owner/library/${kind}/${acting.id}`),
            },
          ]}
          onClose={() => setActingId(null)}
        />
      )}
    </SubScreen>
  );
}
