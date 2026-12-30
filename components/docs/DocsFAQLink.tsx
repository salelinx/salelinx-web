import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/Icon';

export async function DocsFAQLink() {
  const t = await getTranslations('Docs');
  return (
    <div className="flex justify-center text-center">
      <Link
        href="/help/faq"
        className="group inline-flex flex-wrap items-center justify-center gap-x-2 text-sm text-muted transition hover:text-ink"
      >
        <span>{t('faqLinkPrompt')}</span>
        <span className="inline-flex items-center gap-1 font-medium text-ink underline-offset-4 group-hover:underline">
          {t('faqLinkCta')}
          <Icon
            name="arrow-right"
            className="h-4 w-4 transition group-hover:translate-x-0.5"
          />
        </span>
      </Link>
    </div>
  );
}
