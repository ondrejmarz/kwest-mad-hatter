import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { db } from '../../../data/firebase';
import { applyLibraryUpdates } from '../../../data/libraryCopy';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { CardLayout } from '../../../ui/CardLayout';
import { EmptyState } from '../../../ui/EmptyState';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { useSession } from '../../session';

import { FieldChangeList } from './FieldChangeList';
import { choicesOf } from './libraryUpdates';
import { UpdateChips } from './UpdateChips';
import { UpdateNotes } from './UpdateNotes';
import { useLibraryUpdates } from './useLibraryUpdates';

/**
 * "Obnovit z knihovny" (`/tasks/:itemId/restore`, and under the rewards), an organizer's screen
 * (spec 4): a copy the group edited goes back to the library's version, with what changes back and
 * what that costs said first. Should the library have a newer version meanwhile, the same screen
 * takes that update instead. A copy whose library item is gone has nothing to go back to.
 */
export function RestoreFromLibraryScreen({ kind }: { kind: 'task' | 'reward' }) {
  const { t, locale } = useTranslation();
  const { itemId } = useParams();
  const back = kind === 'task' ? '/tasks' : '/rewards';
  const goBack = useGoBack(back);
  const { turnus, role } = useSession();
  const rows = useLibraryUpdates();
  const [busy, setBusy] = useState(false);
  // Restored, the copy leaves the list on its way back; it must not flash "nothing to restore".
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (role !== 'admin') return <Navigate to={back} replace />;
  const row = rows?.find((candidate) => candidate.key === `${kind}:${itemId ?? ''}`) ?? null;

  const restore = async (): Promise<void> => {
    if (turnus === null || row === null || busy) return;
    setBusy(true);
    setError(null);
    const { tasks, rewards } = choicesOf([row]);
    const result = await applyLibraryUpdates(db, turnus.id, tasks, rewards);
    setBusy(false);
    if (result.ok) {
      setDone(true);
      goBack();
    } else {
      setError(t('library.failed'));
    }
  };

  return (
    <SubScreen title={t('library.restore')} backTo={back} loading={rows === null || done}>
      {rows !== null &&
        !done &&
        (row === null ? (
          <EmptyState title={t('library.restoreGone')} />
        ) : (
          <Card>
            <div className="flex flex-col gap-3">
              <CardLayout title={localize(row.name, locale)} chips={<UpdateChips row={row} />} />
              <FieldChangeList changes={row.changes} />
              <div className="flex flex-col gap-2 text-sm text-content-muted">
                <UpdateNotes rows={[row]} />
              </div>
              <FormError message={error} />
              <Button disabled={busy} onClick={() => void restore()}>
                {t(row.restore ? 'library.restore' : 'library.takeOne')}
              </Button>
            </div>
          </Card>
        ))}
    </SubScreen>
  );
}
