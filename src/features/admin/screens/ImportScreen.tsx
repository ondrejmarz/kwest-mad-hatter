import { useMemo } from 'react';
import { Navigate } from 'react-router-dom';

import { db } from '../../../data/firebase';
import {
  applyRewardImport,
  applyTaskImport,
  parseRewards,
  parseTasks,
  splitByName,
} from '../../../data/importCatalog';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Card } from '../../../ui/Card';
import { SubScreen } from '../../../ui/SubScreen';
import { useCatalogRewards, useCatalogTasks, useSession } from '../../session';
import { CatalogImport, type ImportTarget } from '../catalog/CatalogImport';

/** The group's catalog as an import target: rows matched to its items by the Czech name. */
function groupTarget(
  turnusId: string,
  taskNames: ReadonlySet<string>,
  rewardNames: ReadonlySet<string>,
): ImportTarget {
  return {
    preview: (kind, text) => {
      const { toCreate, toUpdate } =
        kind === 'tasks'
          ? splitByName(parseTasks(text), taskNames)
          : splitByName(parseRewards(text), rewardNames);
      return {
        rows: toCreate.length + toUpdate.length,
        created: toCreate.length,
        updated: toUpdate.length,
      };
    },
    apply: async (kind, text) => {
      try {
        return kind === 'tasks'
          ? await applyTaskImport(db, turnusId, parseTasks(text))
          : await applyRewardImport(db, turnusId, parseRewards(text));
      } catch {
        return null;
      }
    },
  };
}

/** "Import z tabulky" (`/profile/import`): the TSV catalog import (spec 10). */
export function ImportScreen() {
  const { t } = useTranslation();
  const { turnus, role } = useSession();
  const tasksState = useCatalogTasks();
  const rewardsState = useCatalogRewards();
  const target = useMemo(
    () =>
      turnus === null || tasksState.status !== 'ready' || rewardsState.status !== 'ready'
        ? null
        : groupTarget(
            turnus.id,
            new Set(tasksState.data.map((task) => task.name.cs)),
            new Set(rewardsState.data.map((reward) => reward.name.cs)),
          ),
    [turnus, tasksState, rewardsState],
  );
  if (role !== 'admin') return <Navigate to="/profile" replace />;
  return (
    <SubScreen title={t('catalog.importTitle')} backTo="/profile" loading={target === null}>
      {target !== null && (
        <Card>
          <CatalogImport target={target} />
        </Card>
      )}
    </SubScreen>
  );
}
