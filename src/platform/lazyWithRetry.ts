import { type ComponentType, lazy, type LazyExoticComponent } from 'react';

/**
 * `React.lazy` that tries the import a few times. React caches a rejected lazy import forever, so a
 * transient network or service-worker blip would otherwise wedge that part of the screen until a
 * full reload. Used for the admin pieces, which live in their own chunk.
 */
export function lazyWithRetry<P extends object>(
  load: () => Promise<ComponentType<P>>,
): LazyExoticComponent<ComponentType<P>> {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
      try {
        return { default: await load() };
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError;
  });
}
