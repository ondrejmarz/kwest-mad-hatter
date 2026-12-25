import { Navigate } from 'react-router-dom';

import { useTranslation } from '../../../i18n/LocaleProvider';
import { Card } from '../../../ui/Card';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { InvitePanel, OrganizersPanel } from '../../organizers';
import { useSession, useTurnus } from '../../session';

const BACK = '/profile';

/** "Seznam organizátorů" (`/profile/organizers`): the group's organizers and unused invites (spec 2). */
export function OrganizersScreen() {
  const { t } = useTranslation();
  const { role } = useSession();
  const turnusState = useTurnus();
  if (role !== 'admin') return <Navigate to={BACK} replace />;
  const group = turnusState.status === 'ready' ? turnusState.data : null;
  return (
    <SubScreen title={t('organizers.listTitle')} backTo={BACK} loading={group === null}>
      {group !== null && (
        <Card>
          <OrganizersPanel turnusId={group.id} memberEpoch={group.memberEpoch} />
        </Card>
      )}
    </SubScreen>
  );
}

/** "Pozvat organizátora" (`/profile/invite`): a one-time invite to pass on (spec 2). */
export function InviteScreen() {
  const { t } = useTranslation();
  const { role } = useSession();
  const turnusState = useTurnus();
  const goBack = useGoBack(BACK);
  if (role !== 'admin') return <Navigate to={BACK} replace />;
  const group = turnusState.status === 'ready' ? turnusState.data : null;
  return (
    <SubScreen title={t('organizers.invite')} backTo={BACK} loading={group === null}>
      {group !== null && (
        <Card>
          <InvitePanel
            turnusId={group.id}
            slug={group.slug}
            groupName={group.name}
            onDone={goBack}
          />
        </Card>
      )}
    </SubScreen>
  );
}
