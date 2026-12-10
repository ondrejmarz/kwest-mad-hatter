import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { isBackLayerOnTop } from '../../ui/backLayers';

import { planTabMove } from './tabMove';

/**
 * Goes to a tab the way the tab bar does, keeping the history short enough for Android's back (see
 * `planTabMove`). Everything that leads to a tab uses it, not a plain `navigate`.
 */
export function useTabNavigate(): (to: string) => void {
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  const overHome = (state as { overHome?: unknown } | null)?.overHome === true;
  const from = (state as { from?: unknown } | null)?.from;
  const openedFrom = typeof from === 'string' ? from : null;

  return useCallback(
    (to: string) => {
      const move = planTabMove(
        { path: pathname, overHome, inDialog: isBackLayerOnTop(), openedFrom },
        to,
      );
      if (move.kind === 'back') void navigate(-1);
      else if (move.kind !== 'stay') {
        void navigate(to, {
          replace: move.kind === 'replace',
          state: move.overHome ? { overHome: true } : null,
        });
      }
    },
    [navigate, pathname, overHome, openedFrom],
  );
}
