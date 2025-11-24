import { PageHeader } from "@/components/page-header";
import { ForecastingClient } from "./forecasting-client";
import {useTranslations} from 'next-intl';

export default function ForecastingPage() {
  const t = useTranslations('ForecastingPage');
  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
      />
      <ForecastingClient />
    </>
  );
}
