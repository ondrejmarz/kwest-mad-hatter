import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import type { RewardFields, TaskFields } from '../../../data/catalogAdmin';
import { deleteLibraryReward, deleteLibraryTask } from '../../../data/deletions';
import { db } from '../../../data/firebase';
import { saveLibraryReward, saveLibraryTask } from '../../../data/transactions/saveLibraryItem';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { Card } from '../../../ui/Card';
import { DeleteCard } from '../../../ui/DeleteCard';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { type LibraryKind, useLibrary } from '../../library';
import { RewardForm } from '../../rewards';
import { TaskForm } from '../../tasks';
import { OwnerGate } from '../OwnerGate';

/**
 * A new library item (`/owner/library/tasks/new`) or an edit of one (`…/:itemId`), the app owner's
 * screen (spec 4), with the same form an organizer edits a group's item with. Saving needs the
 * network: it moves the item's version on, which is what offers the change to the groups. Under an
 * existing item's card the owner deletes it from the library for good; the groups keep their copies.
 */
export function LibraryItemEditScreen({ kind }: { kind: LibraryKind }) {
  return (
    <OwnerGate>
      <LibraryItemEdit kind={kind} />
    </OwnerGate>
  );
}

function LibraryItemEdit({ kind }: { kind: LibraryKind }) {
  const { t, locale } = useTranslation();
  const { itemId } = useParams();
  const back = `/owner/library/${kind}`;
  const goBack = useGoBack(back);
  const library = useLibrary();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // An item this screen deleted is on its way back already; it must not redirect a second time.
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const creating = itemId === undefined;
  const state = kind === 'tasks' ? library.tasks : library.rewards;
  const task =
    kind === 'tasks' && !creating && library.tasks.status === 'ready'
      ? (library.tasks.data.find((candidate) => candidate.id === itemId) ?? null)
      : null;
  const reward =
    kind === 'rewards' && !creating && library.rewards.status === 'ready'
      ? (library.rewards.data.find((candidate) => candidate.id === itemId) ?? null)
      : null;
  const found = creating || task !== null || reward !== null;
  if (!found && state.status !== 'loading' && !deleting) return <Navigate to={back} replace />;
  const item = task ?? reward;

  const remove = async (id: string): Promise<void> => {
    if (deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const result =
        kind === 'tasks' ? await deleteLibraryTask(db, id) : await deleteLibraryReward(db, id);
      if (result.ok) {
        goBack();
        return;
      }
      setDeleteError(t('deletion.offline'));
    } catch {
      setDeleteError(t('common.somethingWrong'));
    }
    setDeleting(false);
  };

  const save = async (write: () => Promise<{ ok: boolean }>): Promise<void> => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await write();
    setBusy(false);
    if (result.ok) goBack();
    else setError(t('library.failed'));
  };

  const title =
    kind === 'tasks'
      ? t(creating ? 'tasks.createTitle' : 'tasks.editTitle')
      : t(creating ? 'rewards.createTitle' : 'rewards.editTitle');

  return (
    <SubScreen title={title} backTo={back} loading={!found}>
      {found && (
        <Card>
          {kind === 'tasks' ? (
            <TaskForm
              initial={task}
              busy={busy}
              error={error}
              onSubmit={(fields: TaskFields) =>
                void save(() => saveLibraryTask(db, itemId ?? null, fields))
              }
            />
          ) : (
            <RewardForm
              initial={reward}
              busy={busy}
              error={error}
              onSubmit={(fields: RewardFields) =>
                void save(() => saveLibraryReward(db, itemId ?? null, fields))
              }
            />
          )}
        </Card>
      )}
      {item !== null && (
        <DeleteCard
          label={t('deletion.deleteItem')}
          confirmLabel={t('deletion.confirm')}
          busy={deleting}
          error={deleteError}
          onConfirm={() => void remove(item.id)}
        >
          <p>{t('deletion.libraryText', { name: localize(item.name, locale) })}</p>
          <p>{t('deletion.libraryCopies')}</p>
        </DeleteCard>
      )}
    </SubScreen>
  );
}
