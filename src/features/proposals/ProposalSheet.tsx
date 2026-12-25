import { db } from '../../data/firebase';
import { withdrawProposal } from '../../data/proposals';
import type { Proposal } from '../../domain/proposal';
import { useTranslation } from '../../i18n/LocaleProvider';
import { localizeAny } from '../../i18n/localize';
import { ActionSheet, type SheetAction } from '../../ui/ActionSheet';
import { useOpenScreen, useSession } from '../session';

import { ProposalHeader } from './ProposalHeader';
import { listOf } from './proposalLists';

/**
 * A tap on a proposal (spec 5). An organizer approves it, on a screen with the form opened on it,
 * or turns it down with a reason. Its author sees it waiting and may withdraw it; nothing hangs on
 * that, so it goes at once.
 */
export function ProposalSheet({
  proposal,
  isAdmin,
  onClose,
}: {
  proposal: Proposal;
  isAdmin: boolean;
  onClose: () => void;
}) {
  const { t, locale } = useTranslation();
  const { turnus } = useSession();
  const openScreen = useOpenScreen();
  const base = `/${listOf(proposal.kind)}/proposals/${proposal.id}`;

  const actions: SheetAction[] = isAdmin
    ? [
        {
          id: 'approve',
          icon: 'check',
          label: t('proposals.approve'),
          onSelect: () => openScreen(`${base}/approve`),
        },
        {
          id: 'reject',
          icon: 'close',
          label: t('proposals.reject'),
          danger: true,
          onSelect: () => openScreen(`${base}/reject`),
        },
      ]
    : [
        {
          id: 'withdraw',
          icon: 'close',
          label: t('proposals.withdraw'),
          danger: true,
          onSelect: () => {
            if (turnus !== null) void withdrawProposal(db, turnus.id, proposal.id);
            onClose();
          },
        },
      ];

  return (
    <ActionSheet
      ariaLabel={localizeAny(proposal.name, locale)}
      header={<ProposalHeader proposal={proposal} />}
      note={
        <p>
          {isAdmin
            ? t('proposals.authorLine', { name: proposal.playerName })
            : t('proposals.waitingNote')}
        </p>
      }
      actions={actions}
      onClose={onClose}
    />
  );
}
