'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

export function EmailConfirmedNote() {
  const t = useTranslations('Auth');
  if (useSearchParams().get('confirmed') !== '1') return null;
  return (
    <p role="status" className="mb-4 text-sm font-medium text-emerald-600 dark:text-emerald-400">
      ✓ {t('confirm.doneTitle')}
    </p>
  );
}
