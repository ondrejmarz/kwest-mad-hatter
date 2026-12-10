import { Navigate } from 'react-router-dom';

import { useTranslation } from '../../../i18n/LocaleProvider';
import { Card } from '../../../ui/Card';
import { SubScreen } from '../../../ui/SubScreen';
import { useCatalogRewards, useCatalogTasks, useSession } from '../../session';
import { CatalogImport } from '../catalog/CatalogImport';

/** "Import z tabulky" (`/profile/import`): the TSV catalog import (spec 10). */
export function ImportScreen() {
  const { t } = useTranslation();
  const { turnus, role } = useSession();
  const tasksState = useCatalogTasks();
  const rewardsState = useCatalogRewards();
  if (role !== 'admin') return <Navigate to="/profile" replace />;
  const ready = turnus !== null && tasksState.status === 'ready' && rewardsState.status === 'ready';
  return (
    <SubScreen title={t('catalog.importTitle')} backTo="/profile" loading={!ready}>
      {ready && (
        <Card>
          <CatalogImport
            turnusId={turnus.id}
            taskNames={new Set(tasksState.data.map((task) => task.name.cs))}
            rewardNames={new Set(rewardsState.data.map((reward) => reward.name.cs))}
          />
        </Card>
      )}
    </SubScreen>
  );
}
