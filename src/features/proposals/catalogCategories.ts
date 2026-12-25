import type { LocalizedText } from '../../domain/types';
import { localize } from '../../i18n/localize';
import type { Locale } from '../../i18n/translate';
import { csCollator } from '../../lib/collator';

/**
 * Distinct category tags across a group's tasks or rewards, keyed by their canonical `cs` identity,
 * sorted as shown. The task list filters by them; a proposal picks from them (spec 5).
 */
export function catalogCategories(
  items: readonly { readonly categories: readonly LocalizedText[] }[],
  locale: Locale,
): readonly LocalizedText[] {
  const byCs = new Map<string, LocalizedText>();
  for (const item of items) {
    for (const category of item.categories) {
      if (!byCs.has(category.cs)) byCs.set(category.cs, category);
    }
  }
  return [...byCs.values()].sort((a, b) =>
    csCollator.compare(localize(a, locale), localize(b, locale)),
  );
}
