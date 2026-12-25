import { useTranslation } from '../../i18n/LocaleProvider';
import { cx } from '../../lib/cx';
import { BackHeading } from '../../ui/BackHeading';
import { buttonClassName } from '../../ui/Button';
import { InnerCard } from '../../ui/InnerCard';
import { Section } from '../../ui/Section';

const GITHUB_URL = 'https://github.com/ondrejmarz/kwest-mad-hatter';

/**
 * "O aplikaci", opened from the app menu like the rules (the entry screen's, or the profile's inside
 * a group): what the app is, what it can do (installing, following the phone's light or dark look)
 * as tiles in one card, and where to report a problem. Which build is running, the entry screen's
 * header and the end of the profile say.
 */
export function AboutScreen({ backTo }: { backTo: string }) {
  const { t } = useTranslation();

  return (
    <section className="flex flex-col gap-6">
      <header>
        <BackHeading title={t('about.title')} backTo={backTo} />
        <p className="mt-2 text-content-muted">{t('about.intro')}</p>
      </header>

      <Section title={t('about.featuresTitle')}>
        <div className="flex flex-col gap-2 rounded-card border border-border bg-surface-raised p-4 md:grid md:grid-cols-2">
          <Tile title={t('about.pwaTitle')} body={t('about.pwaBody')} />
          <Tile title={t('about.themeTitle')} body={t('about.themeBody')} />
        </div>
      </Section>

      <Section title={t('contact.title')}>
        <div className="rounded-card border border-border bg-surface-raised p-4">
          <p className="text-sm text-content-muted">{t('contact.intro')}</p>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer noopener"
            // Styled like a secondary Button (which is a <button>, so it can't be an anchor).
            className={cx(buttonClassName('secondary'), 'mt-3 w-full')}
          >
            {t('contact.github')}
          </a>
        </div>
      </Section>
    </section>
  );
}

/** One thing the app does, as an inner card like the board's round tiles. */
function Tile({ title, body }: { title: string; body: string }) {
  return (
    <InnerCard title={title}>
      <p className="mt-1 text-sm text-content">{body}</p>
    </InnerCard>
  );
}
