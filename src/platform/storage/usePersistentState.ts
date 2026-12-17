import { useCallback, useEffect, useState } from 'react';

function readStored<T>(key: string, initial: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? initial : (JSON.parse(raw) as T);
  } catch {
    return initial;
  }
}

/** The mounted hooks per key, so a value written anywhere on the page reaches all of them. */
const listeners = new Map<string, Set<(value: unknown) => void>>();

/**
 * Stores a preference from outside the screen that owns it, such as the inbox opening the task list
 * on the next round's tasks (spec 7). A `usePersistentState` already mounted on the key follows at
 * once; one mounted later reads it from storage.
 */
export function setPersistentValue<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Persisting the preference is best-effort.
  }
  listeners.get(key)?.forEach((listener) => listener(value));
}

/**
 * `useState` mirrored to `localStorage` under `key`, so a list's sort and filter choices survive
 * a reload and navigation (spec 9). Best-effort: storage can be unavailable (private mode), so
 * every read and write is guarded. The setter takes a value (no updater form), which is all the
 * list controls need. A key that changes (one per player, say) loads its own stored value, and a
 * value set elsewhere through `setPersistentValue` shows up here too.
 */
export function usePersistentState<T>(key: string, initial: T): [T, (value: T) => void] {
  const [entry, setEntry] = useState(() => ({ key, value: readStored(key, initial) }));
  let current = entry;
  if (entry.key !== key) {
    current = { key, value: readStored(key, initial) };
    setEntry(current);
  }

  useEffect(() => {
    const listener = (value: unknown): void => setEntry({ key, value: value as T });
    const forKey = listeners.get(key) ?? new Set();
    listeners.set(key, forKey);
    forKey.add(listener);
    return () => {
      forKey.delete(listener);
      if (forKey.size === 0) listeners.delete(key);
    };
  }, [key]);

  const set = useCallback(
    (value: T) => {
      setEntry({ key, value });
      setPersistentValue(key, value);
    },
    [key],
  );

  return [current.value, set];
}
