/**
 * A task's difficulty as a thin bar along the left edge of its list card (spec 9.2), filled from
 * the bottom by a sixth per level, so the hardest tasks fill it to the top. It stands in the card's
 * padding (`ListCard` widens it for an `edge`), a little in from the edge, and stops where the
 * card's rounded corners begin, so it follows their curve instead of running into it. Only the list
 * shows it; a task's sheet and screens leave it out.
 */
export function DifficultyBar({ value, max = 6 }: { value: number; max?: number }) {
  const filled = Math.min(Math.max(value / max, 0), 1);
  return (
    <span
      role="img"
      aria-label={`${value}/${max}`}
      className="pointer-events-none absolute bottom-6 left-2.5 top-6 w-1 overflow-hidden rounded-full bg-border"
    >
      <span
        className="absolute inset-x-0 bottom-0 rounded-full bg-accent"
        style={{ height: `${filled * 100}%` }}
      />
    </span>
  );
}
