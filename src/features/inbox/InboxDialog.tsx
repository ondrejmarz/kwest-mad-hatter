import type { PlayerId } from '../../domain/ids';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Dialog } from '../../ui/Dialog';
import { SectionLabel } from '../../ui/SectionLabel';

import { InviteCard } from './InviteCard';
import type { InviteEntry } from './inviteEntries';
import type { NoticeItem } from './noticeItems';
import { NoticeRow } from './NoticeRow';
import { ReminderCard } from './ReminderCard';
import type { ReminderItem } from './reminderItems';

/**
 * The inbox behind the bell (spec 7): what waits on the player on top (reminders and the invites
 * waiting on their answer), then the pair invites still in play with what can be done about them,
 * then the notices, the new ones first.
 */
export function InboxDialog({
  reminders,
  waiting,
  active,
  freshKeys,
  leaveInviterIds,
  notices,
  isUnread,
  onReminder,
  onNotice,
  onClose,
}: {
  reminders: readonly ReminderItem[];
  waiting: readonly InviteEntry[];
  active: readonly InviteEntry[];
  /** The invites whose answer this device has not seen yet. */
  freshKeys: ReadonlySet<string>;
  leaveInviterIds: readonly PlayerId[];
  notices: readonly NoticeItem[];
  isUnread: (notice: NoticeItem) => boolean;
  onReminder: (reminder: ReminderItem) => void;
  onNotice: (notice: NoticeItem) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const fresh = notices.filter(isUnread);
  const earlier = notices.filter((notice) => !isUnread(notice));
  const empty =
    reminders.length === 0 && waiting.length === 0 && active.length === 0 && notices.length === 0;
  const rows = (list: readonly NoticeItem[]) =>
    list.map((notice) => (
      <NoticeRow
        key={notice.key}
        item={notice}
        unread={isUnread(notice)}
        {...(notice.opens !== null ? { onOpen: () => onNotice(notice) } : {})}
      />
    ));

  return (
    <Dialog open onClose={onClose} title={t('inbox.title')}>
      {empty ? (
        <p className="text-sm text-content-muted">{t('inbox.empty')}</p>
      ) : (
        <div className="flex flex-col gap-5">
          {reminders.length + waiting.length > 0 && (
            <section className="flex flex-col gap-2">
              <SectionLabel as="h3">{t('inbox.waiting')}</SectionLabel>
              {reminders.map((reminder) => (
                <ReminderCard
                  key={reminder.key}
                  item={reminder}
                  onAct={() => onReminder(reminder)}
                />
              ))}
              {waiting.map((entry) => (
                <InviteCard key={entry.key} entry={entry} leaveInviterIds={leaveInviterIds} />
              ))}
            </section>
          )}
          {active.length > 0 && (
            <section className="flex flex-col gap-2">
              <SectionLabel as="h3">{t('inbox.invites')}</SectionLabel>
              {active.map((entry) => (
                <InviteCard
                  key={entry.key}
                  entry={entry}
                  isNew={freshKeys.has(entry.key)}
                  leaveInviterIds={leaveInviterIds}
                />
              ))}
            </section>
          )}
          {fresh.length > 0 && (
            <section>
              <SectionLabel as="h3" className="mb-1">
                {t('inbox.fresh')}
              </SectionLabel>
              {rows(fresh)}
            </section>
          )}
          {earlier.length > 0 && (
            <section>
              <SectionLabel as="h3" className="mb-1">
                {t('inbox.earlier')}
              </SectionLabel>
              {rows(earlier)}
            </section>
          )}
        </div>
      )}
    </Dialog>
  );
}
