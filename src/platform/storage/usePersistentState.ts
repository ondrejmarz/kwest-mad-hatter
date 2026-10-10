import { useCallback, useState } from 'react';

function readStored<T>(key: string, initial: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? initial : (JSON.parse(raw) as T);
  } catch {
    return initial;
  }
}

/**
 * `useState` mirrored to `localStorage` under `key`, so a list's sort and filter choices survive
 * a reload and navigation (spec 9). Best-effort: storage can be unavailable (private mode), so
 * every read and write is guarded. The setter takes a value (no updater form), which is all the
 * list controls need. A key that changes (one per player, say) loads its own stored value.
 */
export function usePersistentState<T>(key: string, initial: T): [T, (value: T) => void] {
  const [entry, setEntry] = useState(() => ({ key, value: readStored(key, initial) }));
  let current = entry;
  if (entry.key !== key) {
    current = { key, value: readStored(key, initial) };
    setEntry(current);
  }

  const set = useCallback(
    (value: T) => {
      setEntry({ key, value });
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Persisting the preference is best-effort.
      }
    },
    [key],
  );

  return [current.value, set];
}
