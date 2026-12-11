import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { FormError } from '../../../ui/FormError';
import { Spinner } from '../../../ui/Spinner';
import { InviteCodeCard } from '../../organizers';
import { groupErrorKey } from '../groupErrorKey';

import type { Founding } from './useFounding';

/**
 * Where a founding stands (spec 4): writing, stopped by a failure with a way to go on, or done with
 * the first organizer invite to pass on. The group stays hidden until the owner opens it.
 */
export function FoundingStatus({
  founding,
  groupName,
  onDone,
}: {
  founding: Founding;
  groupName: string;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const { slug, busy, error, invite } = founding;

  if (invite !== null && slug !== null) {
    return (
      <Card>
        <div className="flex flex-col gap-3">
          <p className="text-sm text-content-muted">{t('owner.created', { name: groupName })}</p>
          <InviteCodeCard invite={invite} slug={slug} groupName={groupName} />
          <Button onClick={onDone}>{t('common.done')}</Button>
        </div>
      </Card>
    );
  }
  if (busy) {
    return (
      <Card>
        <div className="flex items-center gap-3 text-sm text-content-muted">
          <Spinner />
          <span>{t('founding.working')}</span>
        </div>
      </Card>
    );
  }
  if (error === null || slug === null) return null;
  const { key, params } = groupErrorKey(error);
  return (
    <Card>
      <div className="flex flex-col gap-3">
        <FormError message={t(key, params)} />
        <p className="text-sm text-content-muted">{t('founding.resume')}</p>
        <Button onClick={() => void founding.finish(slug)}>{t('founding.retry')}</Button>
      </div>
    </Card>
  );
}
