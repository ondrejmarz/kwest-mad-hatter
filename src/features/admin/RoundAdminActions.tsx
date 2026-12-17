import { useState } from 'react';

import { db } from '../../data/firebase';
import { setDayLock } from '../../data/transactions/setDayLock';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { useSession, useTurnus } from '../session';

import { CategoriesDialog } from './catalog/CategoriesDialog';
import { EvaluationDialog } from './evaluation/EvaluationDialog';

type Which = 'evaluation' | 'categories' | null;

/**
 * The organizer's actions on the board's round card (spec 9.4): the open categories and the
 * evaluation, each opening its dialog. Lives in the admin feature so it stays in the lazy admin
 * chunk.
 *
 * The round is locked exactly while an evaluation dialog is open, so another admin can't start a
 * second evaluation meanwhile. But if the evaluating device dies with the dialog open, nothing would
 * ever unlock it, so a locked round with no dialog open here offers an explicit unlock.
 */
export function RoundAdminActions() {
  const { t } = useTranslation();
  const { turnus } = useSession();
  const turnusState = useTurnus();
  const [open, setOpen] = useState<Which>(null);
  const [unlocking, setUnlocking] = useState(false);

  const dayLocked =
    turnusState.status === 'ready' && turnusState.data !== null
      ? turnusState.data.dayLocked
      : false;
  // Locked, but not by a dialog on this device: possibly another admin evaluating, or one that
  // crashed mid-evaluation and never unlocked.
  const stuck = dayLocked && open !== 'evaluation';
  const close = (): void => setOpen(null);

  const unlock = (): void => {
    if (turnus === null || unlocking) return;
    setUnlocking(true);
    void setDayLock(db, turnus.id, false).finally(() => setUnlocking(false));
  };

  return (
    <div className="mt-3 flex flex-col gap-2">
      {stuck && (
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-3">
          <p className="text-sm text-content-muted">{t('eval.stuckHint')}</p>
          <Button variant="secondary" disabled={unlocking} onClick={unlock}>
            {t('eval.unlock')}
          </Button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => setOpen('categories')}>
          {t('admin.categoriesButton')}
        </Button>
        <Button disabled={dayLocked} onClick={() => setOpen('evaluation')}>
          {t('admin.evaluation')}
        </Button>
      </div>

      {open === 'evaluation' && <EvaluationDialog onClose={close} />}
      {open === 'categories' && <CategoriesDialog onClose={close} />}
    </div>
  );
}
