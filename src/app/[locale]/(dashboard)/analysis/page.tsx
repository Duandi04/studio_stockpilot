
'use client';
import { PageHeader } from "@/components/page-header";
import { AnalysisClient } from "./analysis-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";
import { useContext } from 'react';
import { UserContext } from '@/context/user-context';
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslations } from "next-intl";

export default function AnalysisPage() {
    const t = useTranslations("AnalysisPage");
    const { currentUser } = useContext(UserContext);

    if (!currentUser) {
      return (
        <>
            <PageHeader
                title={t('title')}
                description={t('description')}
            />
            <div className="grid md:grid-cols-2 gap-6">
                <Skeleton className="h-48 w-full" />
                <Skeleton className="h-48 w-full" />
            </div>
        </>
      )
    }

    // currentUser is guaranteed to be loaded by the layout
    const isCurrentUserAdmin = currentUser?.role === 'Admin';

    if (!isCurrentUserAdmin) {
        return (
            <>
                <PageHeader
                    title={t('title')}
                    description={t('description')}
                />
                <Alert variant="destructive" className="max-w-2xl mx-auto">
                    <ShieldAlert className="h-4 w-4" />
                    <AlertTitle>{t('access_denied_title')}</AlertTitle>
                    <AlertDescription>
                    {t('access_denied_desc')}
                    </AlertDescription>
                </Alert>
           </>
       );
    }

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
      />
      <AnalysisClient />
    </>
  );
}
