
'use client';

import { PageHeader } from '@/components/page-header';
import { NotificationsClient } from './notifications-client';
import { useTranslations } from 'next-intl';

export default function NotificationsPage() {
  const t = useTranslations('NotificationsPage');
  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
      />
      <NotificationsClient />
    </>
  );
}
