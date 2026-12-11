import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { db } from '../../../data/firebase';
import { deleteUnfinishedGroup } from '../../../data/groupSetup';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { formatItems } from '../../../i18n/plurals';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { Dialog } from '../../../ui/Dialog';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { OwnerGate } from '../OwnerGate';
import { useOwnerGroups } from '../useOwnerGroups';

import { FoundingStatus } from './FoundingStatus';
import { useFounding } from './useFounding';

const BACK = '/owner';

/**
 * A group whose founding was cut off (`/owner/finish/:slug`, spec 4): what it was to receive, then
 * finishing it, which copies only what is still missing, or deleting it. Nobody can have joined it
 * meanwhile, so deleting loses nothing but the copies.
 */
export function FinishGroupScreen() {
  return (
    <OwnerGate>
      <FinishGroup />
    </OwnerGate>
  );
}

function FinishGroup() {
  const { t, locale } = useTranslation();
  const { slug } = useParams();
  const goBack = useGoBack(BACK);
  const { groups } = useOwnerGroups();
  const founding = useFounding();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const group = groups?.find((candidate) => candidate.turnus.id === slug)?.turnus ?? null;
  const setup = group?.setup ?? null;
  const source =
    setup?.copyFrom == null
      ? null
      : (groups?.find((candidate) => candidate.turnus.id === setup.copyFrom)?.turnus ?? null);

  // Done here, the invite stays in sight though the group is no longer unfinished.
  if (founding.slug !== null || founding.busy) {
    return (
      <SubScreen title={group?.name ?? t('founding.finishTitle')} backTo={BACK}>
        <FoundingStatus founding={founding} groupName={group?.name ?? ''} onDone={goBack} />
      </SubScreen>
    );
  }
  if (slug === undefined || (groups !== null && (group === null || setup === null))) {
    return <Navigate to={BACK} replace />;
  }

  const remove = async (): Promise<void> => {
    if (deleting) return;
    setDeleting(true);
    setError(null);
    const result = await deleteUnfinishedGroup(db, slug);
    setDeleting(false);
    if (result.ok) goBack();
    else setError(t('owner.failed'));
  };

  return (
    <SubScreen
      title={group?.name ?? t('founding.finishTitle')}
      backTo={BACK}
      loading={setup === null}
    >
      {setup !== null && (
        <Card>
          <div className="flex flex-col gap-3">
            <p className="text-sm text-content-muted">{t('founding.unfinished')}</p>
            <p className="text-sm text-content">
              {setup.copyFrom !== null
                ? t('founding.planCopy', { name: source?.name ?? setup.copyFrom })
                : t('founding.planLibrary', {
                    tasks: formatItems(locale, setup.taskIds.length, 'tasks'),
                    rewards: formatItems(locale, setup.rewardIds.length, 'rewards'),
                  })}
            </p>
            <Button onClick={() => void founding.finish(slug)}>{t('founding.finish')}</Button>
            <Button variant="secondary" onClick={() => setConfirming(true)}>
              {t('founding.delete')}
            </Button>
          </div>
        </Card>
      )}
      {confirming && (
        <Dialog open onClose={() => setConfirming(false)} title={t('founding.deleteTitle')}>
          <div className="flex flex-col gap-3">
            <p className="text-sm text-content-muted">{t('founding.deleteBody')}</p>
            <FormError message={error} />
            <Button variant="danger" disabled={deleting} onClick={() => void remove()}>
              {t('founding.delete')}
            </Button>
          </div>
        </Dialog>
      )}
    </SubScreen>
  );
}
