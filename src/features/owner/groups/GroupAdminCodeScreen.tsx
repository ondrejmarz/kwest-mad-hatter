import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { db } from '../../../data/firebase';
import { disableAdminCode } from '../../../data/organizerAdmin';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { OwnerGate } from '../OwnerGate';

import { useOwnerGroup } from './useOwnerGroup';

const BACK = '/owner';

/** Switching a group's shared organizer code off, from its sheet on the app owner's page (spec 2). */
export function GroupAdminCodeScreen() {
  return (
    <OwnerGate>
      <GroupAdminCode />
    </OwnerGate>
  );
}

function GroupAdminCode() {
  const { t } = useTranslation();
  const group = useOwnerGroup(useParams().groupId);
  const goBack = useGoBack(BACK);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState(false);
  if (group === null) return <Navigate to={BACK} replace />;

  const switchOff = async (): Promise<void> => {
    if (group === undefined || busy) return;
    setBusy(true);
    setFailed(false);
    const result = await disableAdminCode(db, group.id);
    setBusy(false);
    if (result.ok) setDone(true);
    else setFailed(true);
  };

  return (
    <SubScreen title={t('owner.disableAdminCode')} backTo={BACK} loading={group === undefined}>
      <Card>
        {done ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-success">{t('owner.adminCodeOff')}</p>
            <Button onClick={goBack}>{t('common.done')}</Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-content-muted">{t('owner.disableAdminCodeBody')}</p>
            <FormError message={failed ? t('owner.failed') : null} />
            <Button variant="danger" disabled={busy} onClick={() => void switchOff()}>
              {t('owner.disableAdminCodeSubmit')}
            </Button>
          </div>
        )}
      </Card>
    </SubScreen>
  );
}
