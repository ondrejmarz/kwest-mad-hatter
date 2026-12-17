import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * Leaves a page that was opened from somewhere else (the rules, a player's coins). Opened in the app
 * (its opener passed `state.from`), it steps back like the system back does; reached any other way,
 * a reload or a link, it replaces the page with `fallback`, so neither leaves a loop in the history.
 */
export function useGoBack(fallback: string): () => void {
  const navigate = useNavigate();
  const location = useLocation();
  const opened = typeof (location.state as { from?: unknown } | null)?.from === 'string';
  return useCallback(() => {
    if (opened) void navigate(-1);
    else void navigate(fallback, { replace: true });
  }, [navigate, opened, fallback]);
}
