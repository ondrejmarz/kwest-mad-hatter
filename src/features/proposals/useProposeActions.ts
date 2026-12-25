import type { ProposalKind } from '../../domain/proposal';
import { useTranslation } from '../../i18n/LocaleProvider';
import type { ToolbarAction } from '../../ui/ToolbarGroup';
import { useMyPlayer, useOpenScreen, useSession } from '../session';

import { listOf } from './proposalLists';

/**
 * The button on the tasks' or rewards' heading that proposes one (spec 5), for a player with an
 * approved character. An organizer adds items straight away, so has none.
 */
export function useProposeActions(kind: ProposalKind): readonly ToolbarAction[] {
  const { t } = useTranslation();
  const { role } = useSession();
  const myPlayer = useMyPlayer();
  const openScreen = useOpenScreen();
  if (role === 'admin' || myPlayer?.status !== 'approved') return [];
  return [
    {
      icon: 'lightbulb',
      label: t(kind === 'task' ? 'proposals.proposeTask' : 'proposals.proposeReward'),
      onClick: () => openScreen(`/${listOf(kind)}/propose`),
    },
  ];
}
