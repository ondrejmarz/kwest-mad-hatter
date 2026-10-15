import { cx } from '../lib/cx';

/**
 * A task's difficulty as a thin bar along the right edge of its card (spec 9.2), filled from the
 * bottom by a sixth per level, so the hardest tasks fill it to the top. It sits in the padding of
 * whatever holds it, positioned by `className`, so the card keeps the same layout as a reward's.
 */
export function DifficultyBar({
  value,
  max = 6,
  className,
}: {
  value: number;
  max?: number;
  className?: string;
}) {
  const filled = Math.min(Math.max(value / max, 0), 1);
  return (
    <span
      role="img"
      aria-label={`${value}/${max}`}
      className={cx(
        'pointer-events-none absolute w-1 overflow-hidden rounded-full bg-border',
        className,
      )}
    >
      <span
        className="absolute inset-x-0 bottom-0 rounded-full bg-accent"
        style={{ height: `${filled * 100}%` }}
      />
    </span>
  );
}
