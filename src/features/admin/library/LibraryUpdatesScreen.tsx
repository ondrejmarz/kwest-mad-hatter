import { useState } from 'react';
import { Navigate } from 'react-router-dom';

import { db } from '../../../data/firebase';
import { applyLibraryUpdates } from '../../../data/libraryCopy';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { ActionSheet } from '../../../ui/ActionSheet';
import { Button } from '../../../ui/Button';
import { CardGrid } from '../../../ui/CardGrid';
import { CardLayout } from '../../../ui/CardLayout';
import { Dialog } from '../../../ui/Dialog';
import { EmptyState } from '../../../ui/EmptyState';
import { FormError } from '../../../ui/FormError';
import { ListCard } from '../../../ui/ListCard';
import { Section } from '../../../ui/Section';
import { SubScreen } from '../../../ui/SubScreen';
import { useSession } from '../../session';

import { FieldChangeList } from './FieldChangeList';
import { choicesOf, type UpdateRow } from './libraryUpdates';
import { UpdateChips } from './UpdateChips';
import { UpdateNotes } from './UpdateNotes';
import { useLibraryUpdates } from './useLibraryUpdates';

const BACK = '/profile';

/**
 * "Aktualizace z knihovny" (`/profile/library-updates`), an organizer's screen (spec 4): every copy
 * the library has a newer version of, with what that version changes, then every copy the group
 * edited that can go back to the library's version. A tap offers taking an update or restoring a
 * copy; the button below takes all the updates. Either way the organizer is told first when the
 * group's edits get overwritten and how many reservations for the next round a task carries.
 */
export function LibraryUpdatesScreen() {
  const { t, locale } = useTranslation();
  const { turnus, role } = useSession();
  const rows = useLibraryUpdates();
  const [acting, setActing] = useState<string | null>(null);
  const [allOpen, setAllOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (role !== 'admin') return <Navigate to={BACK} replace />;
  const row = rows?.find((candidate) => candidate.key === acting) ?? null;
  const updates = rows?.filter((candidate) => !candidate.restore) ?? [];
  const restores = rows?.filter((candidate) => candidate.restore) ?? [];

  const take = async (chosen: readonly UpdateRow[]): Promise<void> => {
    if (turnus === null || busy) return;
    setBusy(true);
    setError(null);
    const { tasks, rewards } = choicesOf(chosen);
    const result = await applyLibraryUpdates(db, turnus.id, tasks, rewards);
    setBusy(false);
    if (result.ok) {
      setActing(null);
      setAllOpen(false);
    } else {
      setError(t('library.failed'));
    }
  };

  const close = (): void => {
    setActing(null);
    setAllOpen(false);
    setError(null);
  };

  return (
    <SubScreen title={t('library.updatesTitle')} backTo={BACK} loading={rows === null}>
      {rows !== null &&
        (rows.length === 0 ? (
          <EmptyState title={t('library.upToDate')} />
        ) : (
          <>
            {updates.length > 0 && (
              <Section title={t('library.newerTitle')}>
                <UpdateGrid rows={updates} onOpen={setActing} />
                <Button variant="secondary" onClick={() => setAllOpen(true)}>
                  {t('library.takeAll', { count: updates.length })}
                </Button>
              </Section>
            )}
            {restores.length > 0 && (
              <Section title={t('library.editedTitle')}>
                <UpdateGrid rows={restores} onOpen={setActing} />
              </Section>
            )}
          </>
        ))}

      {row !== null && (
        <ActionSheet
          ariaLabel={localize(row.name, locale)}
          header={
            <>
              <CardLayout title={localize(row.name, locale)} chips={<UpdateChips row={row} />} />
              <div className="mt-2">
                <FieldChangeList changes={row.changes} />
              </div>
            </>
          }
          note={
            <>
              <UpdateNotes rows={[row]} />
              <FormError message={error} />
            </>
          }
          actions={[
            {
              id: 'take',
              icon: 'reset',
              label: t(row.restore ? 'library.restore' : 'library.takeOne'),
              onSelect: () => void take([row]),
            },
          ]}
          onClose={close}
        />
      )}

      {allOpen && updates.length > 0 && (
        <Dialog open onClose={close} title={t('library.takeAllTitle')}>
          <div className="flex flex-col gap-3 text-sm text-content-muted">
            <UpdateNotes rows={updates} />
            <FormError message={error} />
            <Button disabled={busy} onClick={() => void take(updates)}>
              {t('library.takeAll', { count: updates.length })}
            </Button>
          </div>
        </Dialog>
      )}
    </SubScreen>
  );
}

function UpdateGrid({
  rows,
  onOpen,
}: {
  rows: readonly UpdateRow[];
  onOpen: (key: string) => void;
}) {
  const { locale } = useTranslation();
  return (
    <CardGrid>
      {rows.map((update) => (
        <ListCard
          key={update.key}
          onClick={() => onOpen(update.key)}
          title={localize(update.name, locale)}
          chips={<UpdateChips row={update} />}
        >
          <div className="mt-2">
            <FieldChangeList changes={update.changes} />
          </div>
        </ListCard>
      ))}
    </CardGrid>
  );
}
