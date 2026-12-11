import { useMemo } from 'react';

import { db } from '../../../data/firebase';
import { parseRewards, parseTasks } from '../../../data/importCatalog';
import {
  applyLibraryRewardImport,
  applyLibraryTaskImport,
  planLibraryRewardImport,
  planLibraryTaskImport,
} from '../../../data/libraryImport';
import type { LibraryReward, LibraryTask } from '../../../domain/library';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { isOnline } from '../../../platform/connectivity/isOnline';
import { Card } from '../../../ui/Card';
import { SubScreen } from '../../../ui/SubScreen';
import { CatalogImport, type ImportTarget } from '../../admin/catalog/CatalogImport';
import { useLibrary } from '../../library';
import { OwnerGate } from '../OwnerGate';

/**
 * The library as an import target (spec 4): rows matched to its items by the Czech name, and only a
 * row that changes an item counts as an update, since only that moves its version on.
 */
function libraryTarget(
  tasks: readonly LibraryTask[],
  rewards: readonly LibraryReward[],
): ImportTarget {
  return {
    preview: (kind, text) => {
      if (kind === 'tasks') {
        const parsed = parseTasks(text);
        const plan = planLibraryTaskImport(parsed, tasks);
        return {
          rows: parsed.length,
          created: plan.toCreate.length,
          updated: plan.toUpdate.length,
        };
      }
      const parsed = parseRewards(text);
      const plan = planLibraryRewardImport(parsed, rewards);
      return { rows: parsed.length, created: plan.toCreate.length, updated: plan.toUpdate.length };
    },
    apply: async (kind, text) => {
      if (!isOnline()) return null;
      try {
        return kind === 'tasks'
          ? await applyLibraryTaskImport(db, parseTasks(text))
          : await applyLibraryRewardImport(db, parseRewards(text));
      } catch {
        return null;
      }
    },
  };
}

/** "Import z tabulky" for the library (`/owner/library/import`), the app owner's screen (spec 4). */
export function LibraryImportScreen() {
  return (
    <OwnerGate>
      <LibraryImport />
    </OwnerGate>
  );
}

function LibraryImport() {
  const { t } = useTranslation();
  const { tasks, rewards } = useLibrary();
  const target = useMemo(
    () =>
      tasks.status === 'ready' && rewards.status === 'ready'
        ? libraryTarget(tasks.data, rewards.data)
        : null,
    [tasks, rewards],
  );
  return (
    <SubScreen title={t('library.importTitle')} backTo="/owner" loading={target === null}>
      {target !== null && (
        <Card>
          <CatalogImport target={target} />
        </Card>
      )}
    </SubScreen>
  );
}
