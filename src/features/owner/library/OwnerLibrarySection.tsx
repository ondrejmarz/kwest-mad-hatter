import { useTranslation } from '../../../i18n/LocaleProvider';
import { Chip } from '../../../ui/Chip';
import { MenuRow } from '../../../ui/MenuRow';
import { Section } from '../../../ui/Section';
import { useLibrary } from '../../library';
import { useOpenScreen } from '../../session';

import { usePendingLibraryProposals } from './usePendingLibraryProposals';

/**
 * "Knihovna" on the app owner's page (spec 4): the library's tasks and rewards with how many there
 * are, the import from a table, and the organizers' proposals for it with how many wait (spec 5).
 * Groups take copies from it when they are founded and later.
 */
export function OwnerLibrarySection() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const { tasks, rewards } = useLibrary();
  const proposals = usePendingLibraryProposals();
  const waiting = proposals.status === 'ready' ? proposals.data.length : 0;
  const count = (state: typeof tasks | typeof rewards) =>
    state.status === 'ready' ? { trailing: <Chip>{state.data.length}</Chip> } : {};

  return (
    <Section title={t('library.title')}>
      <div className="divide-y divide-border rounded-card border border-border bg-surface-raised">
        <MenuRow
          icon="tasks"
          label={t('catalog.tabTasks')}
          {...count(tasks)}
          chevron
          onClick={() => openScreen('/owner/library/tasks')}
        />
        <MenuRow
          icon="rewards"
          label={t('catalog.tabRewards')}
          {...count(rewards)}
          chevron
          onClick={() => openScreen('/owner/library/rewards')}
        />
        <MenuRow
          icon="import"
          label={t('catalog.importTitle')}
          chevron
          onClick={() => openScreen('/owner/library/import')}
        />
        <MenuRow
          icon="lightbulb"
          label={t('library.proposalsTitle')}
          {...(waiting > 0 ? { trailing: <Chip tone="accent">{waiting}</Chip> } : {})}
          chevron
          onClick={() => openScreen('/owner/proposals')}
        />
      </div>
    </Section>
  );
}
