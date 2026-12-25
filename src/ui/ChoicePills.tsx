import { useId } from 'react';

import { cx } from '../lib/cx';

export interface ChoiceOption<Id extends string> {
  readonly id: Id;
  readonly label: string;
  /** Can't be chosen at all; shown struck through, with the reason in the hint below. */
  readonly blocked?: boolean;
}

/**
 * Choosing one or a few from a short list, such as a pair partner or a punishment's targets
 * (spec 7, 8): every option is a pill in a wrapping row, the look of the rules' section shortcuts.
 * With `max` 1 a tap moves the choice; above it, a tap adds or drops one, and once `max` are chosen
 * the others rest until one is dropped. A counter beside the label shows how many are chosen. With
 * `ariaLabel` instead of `label` the row stands alone, such as a switch between two directions.
 */
export function ChoicePills<Id extends string>({
  label,
  ariaLabel,
  hint,
  options,
  selected,
  max,
  onChange,
}: {
  label?: string;
  /** The group's accessible name when no visible `label` heads it. */
  ariaLabel?: string;
  /** A line under the pills, such as why some are struck through. */
  hint?: string;
  options: readonly ChoiceOption<Id>[];
  selected: readonly Id[];
  max: number;
  onChange: (selected: readonly Id[]) => void;
}) {
  const labelId = useId();
  const full = max > 1 && selected.length >= max;

  const toggle = (id: Id): void => {
    if (selected.includes(id)) onChange(selected.filter((other) => other !== id));
    else if (max === 1) onChange([id]);
    else if (!full) onChange([...selected, id]);
  };

  return (
    <div className="flex flex-col gap-2">
      {label !== undefined && (
        <div className="flex items-baseline justify-between gap-3">
          <span id={labelId} className="text-sm font-medium text-content-muted">
            {label}
          </span>
          {max > 1 && (
            <span className="shrink-0 text-sm tabular-nums text-content-muted">
              {selected.length}/{max}
            </span>
          )}
        </div>
      )}
      <div
        role="group"
        aria-labelledby={label !== undefined ? labelId : undefined}
        aria-label={label === undefined ? ariaLabel : undefined}
        className="flex flex-wrap gap-2"
      >
        {options.map((option) => {
          const chosen = selected.includes(option.id);
          const resting = !chosen && (option.blocked === true || full);
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={chosen}
              disabled={resting}
              onClick={() => toggle(option.id)}
              className={cx(
                'rounded-inner border px-3 py-1.5 text-sm transition-colors',
                chosen
                  ? 'border-accent bg-accent text-white'
                  : 'border-border bg-surface text-content',
                resting && 'cursor-not-allowed opacity-50',
                option.blocked === true && !chosen && 'line-through',
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {hint !== undefined && <p className="text-xs text-content-muted">{hint}</p>}
    </div>
  );
}
