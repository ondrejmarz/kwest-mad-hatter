import { cx } from '../../lib/cx';
import { CoinAmount } from '../../ui/CoinAmount';

import type { OutcomeItem, VerdictTone } from './describeRoundResult';

/** A tick or a cross, as on a pair invite; a punishment landing on the player gets no mark. */
const MARKS: Record<VerdictTone, string | null> = { success: '✓', danger: '✗', targeted: null };

/**
 * One line of the round results: the task or reward on the left with the coins it moved on the
 * right, then the verdict and the plain reasons under it.
 */
export function OutcomeRow({ item }: { item: OutcomeItem }) {
  const mark = item.verdict !== null ? MARKS[item.verdict.tone] : null;
  return (
    <div className="py-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 break-words text-content">{item.title}</span>
        {item.delta !== null && (
          <CoinAmount amount={item.delta} signed className="shrink-0 text-sm" />
        )}
      </div>
      {item.verdict !== null && (
        <p
          className={cx(
            'text-sm',
            item.verdict.tone === 'success' ? 'text-success' : 'text-danger',
          )}
        >
          {mark !== null && <span aria-hidden>{mark} </span>}
          {item.verdict.label}
        </p>
      )}
      {item.notes.map((note) => (
        <p key={note} className="text-sm text-content-muted">
          {note}
        </p>
      ))}
    </div>
  );
}
