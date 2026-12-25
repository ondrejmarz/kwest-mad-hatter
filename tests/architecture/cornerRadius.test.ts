import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * One radius family (see the corners note in tailwind.config.ts): an outer surface is
 * `rounded-card`, everything inside one is `rounded-inner`, and a round icon button or a dot is
 * `rounded-full`. This scans every source file under src and fails on any other Tailwind radius,
 * so a stray `rounded-xl` from an older screen or a copied snippet can't creep back in.
 */
const SRC_DIR = join(process.cwd(), 'src');

// `rounded-xl`, `rounded-t-lg`, `md:rounded-2xl`, `rounded-[10px]` and the like.
const FORBIDDEN = /\brounded(?:-[trblse]{1,2})?-(?:sm|md|lg|xl|2xl|3xl|\[[^\]]*\])(?![\w-])/g;

function collectSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...collectSourceFiles(full));
    } else if (/\.(tsx?|css)$/.test(full)) {
      files.push(full);
    }
  }
  return files;
}

describe('corner radius', () => {
  const files = collectSourceFiles(SRC_DIR);

  it('finds source to check', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it('recognises the radii it forbids', () => {
    const sample = 'rounded-xl rounded-2xl rounded-lg rounded-t-xl rounded-[10px]';
    expect(sample.match(FORBIDDEN)).toHaveLength(5);
    expect('rounded-card rounded-inner rounded-full rounded'.match(FORBIDDEN)).toBeNull();
  });

  it.each(files)('%s uses only rounded-card, rounded-inner or rounded-full', (file) => {
    const found = readFileSync(file, 'utf8').match(FORBIDDEN) ?? [];
    expect(found, `${file} must not use ${found.join(', ')}`).toEqual([]);
  });
});
