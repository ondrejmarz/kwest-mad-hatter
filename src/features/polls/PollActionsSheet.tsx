import type { PollDoc } from '../../data/schemas/poll';
import { useTranslation } from '../../i18n/LocaleProvider';
import { ActionSheet, type SheetAction } from '../../ui/ActionSheet';
import { useOpenScreen, useSession } from '../session';

import { PollHeader } from './PollHeader';

/**
 * A tap on a poll: its detail (voting, the results, a change of vote) and, for an organizer, the
 * poll's editing, each on a screen of its own.
 */
export function PollActionsSheet({ poll, onClose }: { poll: PollDoc; onClose: () => void }) {
  const { t } = useTranslation();
  const { role } = useSession();
  const openScreen = useOpenScreen();
  const actions: SheetAction[] = [
    {
      id: 'detail',
      icon: 'eye',
      label: t('polls.detail'),
      onSelect: () => openScreen(`/board/polls/${poll.id}`),
    },
    ...(role === 'admin'
      ? [
          {
            id: 'edit',
            icon: 'pencil' as const,
            label: t('polls.editPoll'),
            onSelect: () => openScreen(`/board/polls/${poll.id}/edit`),
          },
        ]
      : []),
  ];
  return (
    <ActionSheet
      ariaLabel={poll.title}
      header={<PollHeader poll={poll} />}
      actions={actions}
      onClose={onClose}
    />
  );
}
