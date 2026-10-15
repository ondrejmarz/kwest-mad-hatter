import type { ReactNode } from 'react';

import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';

/**
 * Taking a solo task for the current round (spec 7), shown above the reservation part of the task
 * dialog. A player with no task takes it; one who already holds a task switches to it. When that
 * leaves a pair partner without theirs, the button takes the warning colour and the dialog's note
 * sits right under it.
 */
export function TakeNowSection({
  switching,
  leavesPairNote,
  busy,
  onTake,
}: {
  /** The player already holds a task this round, so taking this one swaps it. */
  switching: boolean;
  leavesPairNote: ReactNode;
  busy: boolean;
  onTake: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="mb-4 flex flex-col gap-2">
      <p className="text-sm text-content-muted">
        {switching ? t('tasks.switchNowHint') : t('tasks.takeNowHint')}
      </p>
      <Button
        variant={leavesPairNote !== null ? 'warning' : 'primary'}
        disabled={busy}
        onClick={onTake}
      >
        {switching ? t('tasks.switchNow') : t('tasks.takeNow')}
      </Button>
      {leavesPairNote}
    </div>
  );
}
