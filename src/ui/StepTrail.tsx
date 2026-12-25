import { cx } from '../lib/cx';

/**
 * A wizard's steps in a row under its heading, numbered, the current one in the accent colour: the
 * founding of a group and the round evaluation read the same way.
 */
export function StepTrail({ labels, current }: { labels: readonly string[]; current: number }) {
  return (
    <ol className="-mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
      {labels.map((label, index) => (
        <li
          key={label}
          aria-current={index === current ? 'step' : undefined}
          className={cx(index === current ? 'font-semibold text-accent' : 'text-content-muted')}
        >
          {index + 1}. {label}
        </li>
      ))}
    </ol>
  );
}
