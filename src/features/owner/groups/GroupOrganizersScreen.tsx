import { Navigate, useParams } from 'react-router-dom';

import { useTranslation } from '../../../i18n/LocaleProvider';
import { Card } from '../../../ui/Card';
import { SubScreen } from '../../../ui/SubScreen';
import { useGoBack } from '../../../ui/useGoBack';
import { InvitePanel, OrganizersPanel } from '../../organizers';
import { OwnerGate } from '../OwnerGate';

import { useOwnerGroup } from './useOwnerGroup';

const BACK = '/owner';

/** A group's organizers and unused invites, from its sheet on the app owner's page (spec 2). */
export function GroupOrganizersScreen() {
  return (
    <OwnerGate>
      <GroupOrganizers />
    </OwnerGate>
  );
}

function GroupOrganizers() {
  const { t } = useTranslation();
  const group = useOwnerGroup(useParams().groupId);
  if (group === null) return <Navigate to={BACK} replace />;
  return (
    <SubScreen title={t('organizers.title')} backTo={BACK} loading={group === undefined}>
      {group !== undefined && (
        <Card>
          <OrganizersPanel turnusId={group.id} memberEpoch={group.memberEpoch} />
        </Card>
      )}
    </SubScreen>
  );
}

/** A new organizer invite for a group, from its sheet on the app owner's page (spec 2). */
export function GroupInviteScreen() {
  return (
    <OwnerGate>
      <GroupInvite />
    </OwnerGate>
  );
}

function GroupInvite() {
  const { t } = useTranslation();
  const group = useOwnerGroup(useParams().groupId);
  const goBack = useGoBack(BACK);
  if (group === null) return <Navigate to={BACK} replace />;
  return (
    <SubScreen title={t('organizers.invite')} backTo={BACK} loading={group === undefined}>
      {group !== undefined && (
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
