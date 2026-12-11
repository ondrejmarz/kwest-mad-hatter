import { serializeLocalized } from '../../../data/importCatalog';
import type { FieldChange } from '../../../domain/library';
import type { LocalizedText } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { formatCoins } from '../../../i18n/plurals';
import type { Locale, TranslationKey } from '../../../i18n/translate';
import { categoryLabel } from '../../../lib/category';
import { formatGroupSize } from '../../../lib/group';

const LABELS: Record<FieldChange['field'], TranslationKey> = {
  name: 'library.fields.name',
  description: 'library.fields.description',
  categories: 'library.fields.categories',
  difficulty: 'library.fields.difficulty',
  coins: 'library.fields.coins',
  size: 'library.fields.size',
  price: 'library.fields.price',
  form: 'library.fields.form',
  targets: 'library.fields.targets',
};

/**
 * A text as the reader sees it; when that hides the change (only a translation moved), all three
 * languages as the forms write them.
 */
function texts(
  before: readonly LocalizedText[],
  after: readonly LocalizedText[],
  locale: Locale,
): [string, string] {
  const show = (list: readonly LocalizedText[]): string =>
    list.map((text) => categoryLabel(localize(text, locale))).join(', ');
  const shown: [string, string] = [show(before), show(after)];
  if (shown[0] !== shown[1]) return shown;
  const full = (list: readonly LocalizedText[]): string => list.map(serializeLocalized).join(', ');
  return [full(before), full(after)];
}

/** What a library update changes, field by field: the group's value struck out, the new one below. */
export function FieldChangeList({ changes }: { changes: readonly FieldChange[] }) {
  const { t, locale } = useTranslation();

  const values = (change: FieldChange): [string, string] => {
    switch (change.field) {
      case 'name':
      case 'description':
        return texts([change.before], [change.after], locale);
      case 'categories':
        return texts(change.before, change.after, locale);
      case 'difficulty':
        return [String(change.before), String(change.after)];
      case 'coins':
      case 'price':
        return [formatCoins(locale, change.before), formatCoins(locale, change.after)];
      case 'size':
      case 'targets':
        return [
          formatGroupSize(change.before.min, change.before.max),
          formatGroupSize(change.after.min, change.after.max),
        ];
      case 'form':
        return [t(`rewards.forms.${change.before}`), t(`rewards.forms.${change.after}`)];
    }
  };

  return (
    <dl className="flex flex-col gap-2 text-sm">
      {changes.map((change) => {
        const [before, after] = values(change);
        return (
          <div key={change.field}>
            <dt className="text-xs font-medium text-content-muted">{t(LABELS[change.field])}</dt>
            <dd className="text-content-muted line-through">{before === '' ? '–' : before}</dd>
            <dd className="text-content">{after === '' ? '–' : after}</dd>
          </div>
        );
      })}
    </dl>
  );
}
