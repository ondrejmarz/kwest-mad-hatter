import { createPortal } from 'react-dom';

import { type ToolbarAction, ToolbarGroup } from '../../ui/ToolbarGroup';

import { useShell } from './shellContext';

/**
 * A tab's own buttons ("+", the library, a proposal), shown on its heading's row at the right. The
 * shell owns the heading, so the screen hands them over to the place it keeps there.
 */
export function HeadingActions({ actions }: { actions: readonly ToolbarAction[] }) {
  const { headingActions } = useShell();
  if (headingActions === null || actions.length === 0) return null;
  return createPortal(<ToolbarGroup actions={actions} />, headingActions);
}
