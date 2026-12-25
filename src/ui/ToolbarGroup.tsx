import { cx } from '../lib/cx';

import { Icon, type IconName } from './Icon';

export interface ToolbarAction {
  readonly icon: IconName;
  /** Names the button to a screen reader and in a tooltip; the button shows only its icon. */
  readonly label: string;
  readonly onClick: () => void;
}

/**
 * A screen's own buttons beside its heading, in the iOS toolbar's manner: the tab bar's glass, but
 * smaller than the bar, a touch target high. One button is a circle; two or more share one capsule.
 */
export function ToolbarGroup({ actions }: { actions: readonly ToolbarAction[] }) {
  if (actions.length === 0) return null;
  return (
    <div
      className={cx(
        'glass-bar flex shrink-0 items-center rounded-full border border-border/70',
        actions.length > 1 && 'px-0.5',
      )}
    >
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          aria-label={action.label}
          title={action.label}
          onClick={action.onClick}
          className="flex h-11 w-11 items-center justify-center rounded-full text-content transition-colors active:bg-content/10"
        >
          <Icon name={action.icon} className="h-5 w-5" />
        </button>
      ))}
    </div>
  );
}
