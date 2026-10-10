import type { PlayerId } from '../../domain/ids';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Dialog } from '../../ui/Dialog';

import { InviteCard } from './InviteCard';
import type { InviteEntry } from './inviteEntries';

/**
 * A new pair invite, opened on its own the first time this device sees it (spec 7), so it can be
 * answered right away. Closed unanswered, it waits in the inbox.
 */
export function InvitePopup({
  entry,
  leaveInviterIds,
  onClose,
}: {
  entry: InviteEntry;
  leaveInviterIds: readonly PlayerId[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog open onClose={onClose} title={t('inbox.inviteTitle')}>
      <InviteCard entry={entry} framed={false} leaveInviterIds={leaveInviterIds} />
    </Dialog>
  );
}
