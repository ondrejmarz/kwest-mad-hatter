import type { RoundResultDoc } from '../../data/schemas/roundResult';
import type { PlayerId } from '../../domain/ids';
import { useTranslation } from '../../i18n/LocaleProvider';
import { CoinAmount } from '../../ui/CoinAmount';
import { Dialog } from '../../ui/Dialog';
import { SectionLabel } from '../../ui/SectionLabel';
import { summarizeRoundResult } from '../rounds';

import { InviteCard } from './InviteCard';
import type { InviteEntry } from './inviteEntries';
import { NoticeRow } from './NoticeRow';

/**
 * The inbox behind the bell (spec 7): the invites waiting on the player's answer on top, then the
 * pair invites still in play with what can be done about them, then the notices, the new ones
 * first. For now the one notice is the last round's results, kept until the next evaluation.
 */
export function InboxDialog({
  waiting,
  active,
  freshKeys,
  leaveInviterIds,
  roundResult,
  roundResultUnread,
  onOpenRoundResult,
  onClose,
}: {
  waiting: readonly InviteEntry[];
  active: readonly InviteEntry[];
  /** The invites whose answer this device has not seen yet. */
  freshKeys: ReadonlySet<string>;
  leaveInviterIds: readonly PlayerId[];
  roundResult: RoundResultDoc | null;
  roundResultUnread: boolean;
  onOpenRoundResult: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const notices =
    roundResult !== null
      ? [
          {
            key: 'round',
            unread: roundResultUnread,
            row: (
              <NoticeRow
                key="round"
                title={t('results.title', { day: roundResult.day })}
                detail={summarizeRoundResult(roundResult, t)}
                trailing={
                  <CoinAmount
                    amount={roundResult.coinsAfter - roundResult.coinsBefore}
                    signed
                    className="shrink-0 text-sm"
                  />
                }
                unread={roundResultUnread}
                onOpen={onOpenRoundResult}
              />
            ),
          },
        ]
      : [];
  const fresh = notices.filter((notice) => notice.unread);
  const earlier = notices.filter((notice) => !notice.unread);
  const empty = waiting.length === 0 && active.length === 0 && notices.length === 0;

  return (
    <Dialog open onClose={onClose} title={t('inbox.title')}>
      {empty ? (
        <p className="text-sm text-content-muted">{t('inbox.empty')}</p>
      ) : (
        <div className="flex flex-col gap-5">
          {waiting.length > 0 && (
            <section className="flex flex-col gap-2">
              <SectionLabel as="h3">{t('inbox.waiting')}</SectionLabel>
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
              {fresh.map((notice) => notice.row)}
            </section>
          )}
          {earlier.length > 0 && (
            <section>
              <SectionLabel as="h3" className="mb-1">
                {t('inbox.earlier')}
              </SectionLabel>
              {earlier.map((notice) => notice.row)}
            </section>
          )}
        </div>
      )}
    </Dialog>
  );
}
