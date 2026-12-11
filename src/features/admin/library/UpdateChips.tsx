import { useTranslation } from '../../../i18n/LocaleProvider';
import { Chip } from '../../../ui/Chip';

import type { UpdateRow } from './libraryUpdates';

/** What an update is about: a task or a reward, and whether the group edited its copy. */
export function UpdateChips({ row }: { row: UpdateRow }) {
  const { t } = useTranslation();
  return (
    <>
      <Chip>{t(row.kind === 'task' ? 'library.kindTask' : 'library.kindReward')}</Chip>
      {row.modified && <Chip tone="warning">{t('library.modifiedChip')}</Chip>}
    </>
  );
}
