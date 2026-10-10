import { useTranslation } from '../../i18n/LocaleProvider';
import { CoinAmount } from '../../ui/CoinAmount';

import type { NoticeItem } from './noticeItems';

/**
 * One notice in the inbox: what happened and a line about it, the coins it moved on the right, and a
 * dot while it is new to this device. One that leads somewhere opens it on a tap.
 */
export function NoticeRow({
  item,
  unread,
  onOpen,
}: {
  item: NoticeItem;
  unread: boolean;
  onOpen?: () => void;
}) {
  const { t } = useTranslation();
  const content = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-content">{item.title}</span>
        {item.detail !== '' && (
          <span className="block text-xs text-content-muted">{item.detail}</span>
        )}
      </span>
      {item.delta !== null && (
        <CoinAmount amount={item.delta} signed className="shrink-0 text-sm" />
      )}
      {unread && (
        <span className="h-2 w-2 shrink-0 rounded-full bg-accent">
          <span className="sr-only">{t('inbox.fresh')}</span>
        </span>
      )}
    </>
  );
  const row = 'flex w-full items-center gap-3 border-t border-border py-2 text-left';
  return onOpen !== undefined ? (
    <button type="button" onClick={onOpen} className={row}>
      {content}
    </button>
  ) : (
    <div className={row}>{content}</div>
  );
}
