import { useState } from 'react';

import { db } from '../../data/firebase';
import { setDayLock } from '../../data/transactions/setDayLock';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { useOpenScreen, useSession, useTurnus } from '../session';

/**
 * The organizer's actions on the board's round card (spec 9.4): the open categories and the
 * evaluation, each a page of its own. Lives in the admin feature so it stays in the lazy admin
 * chunk.
 *
 * The round is locked exactly while an evaluation page is open, so another admin can't start a
 * second evaluation meanwhile. But if the evaluating device dies with the page open, nothing would
 * ever unlock it, so a locked round seen from the board (never from the evaluation page itself)
 * offers an explicit unlock.
 */
export function RoundAdminActions() {
  const { t } = useTranslation();
  const { turnus } = useSession();
  const turnusState = useTurnus();
  const openScreen = useOpenScreen();
  const [unlocking, setUnlocking] = useState(false);

  const dayLocked =
    turnusState.status === 'ready' && turnusState.data !== null
      ? turnusState.data.dayLocked
      : false;
  // Locked while the board shows: another admin evaluating, or one that crashed mid-evaluation and
  // never unlocked. Leaving the evaluation page here unlocks at once (a local write), so it never
  // flashes up on the way back.
  const stuck = dayLocked;

  const unlock = (): void => {
    if (turnus === null || unlocking) return;
    setUnlocking(true);
    void setDayLock(db, turnus.id, false).finally(() => setUnlocking(false));
  };

  return (
    <div className="mt-3 flex flex-col gap-2">
      {stuck && (
        <div className="flex flex-col gap-2 rounded-inner border border-border bg-surface p-3">
          <p className="text-sm text-content-muted">{t('eval.stuckHint')}</p>
          <Button variant="secondary" disabled={unlocking} onClick={unlock}>
            {t('eval.unlock')}
          </Button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => openScreen('/board/categories')}>
          {t('admin.categoriesButton')}
        </Button>
        <Button disabled={dayLocked} onClick={() => openScreen('/board/evaluation')}>
          {t('admin.evaluation')}
        </Button>
      </div>
    </div>
  );
}
