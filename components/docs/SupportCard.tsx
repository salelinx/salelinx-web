import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/Icon';

export async function SupportCard() {
  const t = await getTranslations('Docs.support');
  return (
    <div className="flex flex-col items-start gap-6 rounded-3xl bg-cream p-6 sm:rounded-[30px] sm:p-8 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink/[0.06] text-ink/80">
          <Icon name="life-buoy" />
        </span>
        <div>
          <h3 className="text-lg font-[650] tracking-[-0.025em] rtl:tracking-normal">
            {t('title')}
          </h3>
          <p className="mt-1 text-sm text-muted">
            {t('body')}
          </p>
        </div>
      </div>
      <Link
        href="/help/support"
        className="shrink-0 inline-flex h-12 items-center rounded-xl bg-ink px-5 font-medium text-white transition-colors hover:bg-ink/85"
      >
        {t('cta')}
      </Link>
    </div>
  );
}
