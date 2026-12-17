import { useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { db } from '../../../data/firebase';
import { addFromLibrary } from '../../../data/libraryCopy';
import { ownedLibraryIds } from '../../../domain/library';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { formatItems } from '../../../i18n/plurals';
import { Button } from '../../../ui/Button';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import {
  type LibraryKind,
  LibraryPicker,
  rewardListItem,
  taskListItem,
  useLibrary,
} from '../../library';
import { useCatalogRewards, useCatalogTasks, useSession } from '../../session';

/**
 * "Přidat z knihovny" (`/tasks/library`, `/rewards/library`), an organizer's screen (spec 4): the
 * library picker over what the group does not have yet, then one button that copies the picked
 * items in. Each copy is the group's from then on; the library only ever offers it updates.
 */
export function AddFromLibraryScreen({ kind }: { kind: LibraryKind }) {
  const { t, locale } = useTranslation();
  const { turnus, role } = useSession();
  const library = useLibrary();
  const tasksState = useCatalogTasks();
  const rewardsState = useCatalogRewards();
  const back = kind === 'tasks' ? '/tasks' : '/rewards';
  const goBack = useGoBack(back);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const libraryState = kind === 'tasks' ? library.tasks : library.rewards;
  const groupState = kind === 'tasks' ? tasksState : rewardsState;
  const items = useMemo(() => {
    if (kind === 'tasks') {
      return library.tasks.status === 'ready' ? library.tasks.data.map(taskListItem) : [];
    }
    return library.rewards.status === 'ready' ? library.rewards.data.map(rewardListItem) : [];
  }, [kind, library.tasks, library.rewards]);
  const owned = useMemo(
    () => ownedLibraryIds(groupState.status === 'ready' ? groupState.data : []),
    [groupState],
  );

  if (role !== 'admin') return <Navigate to={back} replace />;
  const ready = turnus !== null && libraryState.status === 'ready' && groupState.status === 'ready';

  const add = async (): Promise<void> => {
    if (turnus === null || busy || selected.length === 0) return;
    const chosen = new Set(selected);
    setBusy(true);
    setError(null);
    const result =
      kind === 'tasks'
        ? await addFromLibrary(
            db,
            turnus.id,
            library.tasks.status === 'ready'
              ? library.tasks.data.filter((task) => chosen.has(task.id))
              : [],
            [],
          )
        : await addFromLibrary(
            db,
            turnus.id,
            [],
            library.rewards.status === 'ready'
              ? library.rewards.data.filter((reward) => chosen.has(reward.id))
              : [],
          );
    setBusy(false);
    if (result.ok) goBack();
    else setError(t('library.failed'));
  };

  return (
    <SubScreen title={t('library.addTitle')} backTo={back} loading={!ready}>
      {ready && (
        <>
          <LibraryPicker
            kind={kind}
            items={items}
            owned={owned}
            selected={selected}
            onChange={setSelected}
          />
          <FormError message={error} />
          <Button onClick={() => void add()} disabled={busy || selected.length === 0}>
            {t('library.addSubmit', { items: formatItems(locale, selected.length, kind) })}
          </Button>
        </>
      )}
    </SubScreen>
  );
}
