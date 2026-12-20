import { useTranslation } from '../../../i18n/LocaleProvider';
import { TextArea } from '../../../ui/TextArea';
export function TermsField({
  value,
  onChange,
}: {
  value: string;
  onChange: (text: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <TextArea
        label={t('terms.title')}
        rows={6}
        maxLength={20000}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <p className="mt-1 text-xs text-content-muted">{t('terms.hint')}</p>
    </div>
  );
}
