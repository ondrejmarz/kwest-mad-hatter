import { useState } from 'react';

import { db } from '../../data/firebase';
import type { PollDoc } from '../../data/schemas/poll';
import { castVote } from '../../data/transactions/castVote';
import { useTranslation } from '../../i18n/LocaleProvider';
import { cx } from '../../lib/cx';
import { Button } from '../../ui/Button';
import { FormError } from '../../ui/FormError';
import { useMyPlayer, useSession } from '../session';

import { pollErrorMessage } from './pollText';

/**
 * Voting in a poll: every option is a full-width row to tap, a round mark when only one
 * may be chosen and a square one when several may. Prefilled with the current vote when changing it.
 */
export function VoteForm({
  poll,
  initial,
  onDone,
  onCancel,
}: {
  poll: PollDoc;
  initial: readonly number[];
  onDone: () => void;
  /** Offered while changing an earlier vote, to keep it as it was. */
  onCancel?: () => void;
}) {
  const { t } = useTranslation();
  const { turnus } = useSession();
  const myPlayer = useMyPlayer();
  const [selected, setSelected] = useState<readonly number[]>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (index: number): void => {
    setError(null);
    if (!poll.multiple) setSelected([index]);
    else if (selected.includes(index)) setSelected(selected.filter((other) => other !== index));
    else setSelected([...selected, index]);
  };

  const submit = (): void => {
    if (turnus === null || myPlayer === null || busy) return;
    setBusy(true);
    void castVote(db, turnus.id, poll.id, myPlayer.id, selected).then((result) => {
      setBusy(false);
      if (result.ok) {
        onDone();
      } else {
        const message = pollErrorMessage(result.error);
        setError(t(message.key, message.params));
      }
    });
  };

  return (
    <div className="mt-3 flex flex-col gap-2">
      <div role={poll.multiple ? 'group' : 'radiogroup'} className="flex flex-col gap-2">
        {poll.options.map((label, index) => {
          const chosen = selected.includes(index);
          return (
            <button
              key={index}
              type="button"
              role={poll.multiple ? 'checkbox' : 'radio'}
              aria-checked={chosen}
              onClick={() => toggle(index)}
              className={cx(
                'tap-target flex w-full items-center gap-3 rounded-inner border px-3 py-2 text-left text-sm',
                chosen ? 'border-accent bg-accent/10 text-content' : 'border-border text-content',
              )}
            >
              <span
                aria-hidden="true"
                className={cx(
                  'flex h-4 w-4 shrink-0 items-center justify-center border-2',
                  poll.multiple ? 'rounded' : 'rounded-full',
                  chosen ? 'border-accent bg-accent' : 'border-content-muted',
                )}
              >
                {chosen && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
              </span>
              <span className="min-w-0 break-words">{label}</span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-content-muted">
        {t(poll.multiple ? 'polls.pickMany' : 'polls.pickOne')}
      </p>
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        {onCancel !== undefined && (
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            {t('polls.cancel')}
          </Button>
        )}
        <Button onClick={submit} disabled={busy || selected.length === 0}>
          {t('polls.vote')}
        </Button>
      </div>
    </div>
  );
}
