import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { isBackLayerOnTop } from '../../ui/backLayers';

/**
 * Opens a screen of its own from a card's actions or a menu (a player's coins, a poll's detail),
 * remembering where it came from so its back arrow, the system back and that tab all return there
 * (`state.from`). Opened from an action sheet, the screen takes the sheet's history entry, so back
 * lands on the list the sheet was opened over, not on the sheet again.
 */
export function useOpenScreen(): (to: string) => void {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return useCallback(
    (to: string) => void navigate(to, { replace: isBackLayerOnTop(), state: { from: pathname } }),
    [navigate, pathname],
  );
}
