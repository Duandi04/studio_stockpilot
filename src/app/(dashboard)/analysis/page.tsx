
'use client';
import { PageHeader } from "@/components/page-header";
import { AnalysisClient } from "./analysis-client";
import type { User } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";


interface AnalysisPageProps {
  currentUser: User | null;
}

export default function AnalysisPage({ currentUser }: AnalysisPageProps) {
    const isCurrentUserAdmin = currentUser?.role === 'Admin';

    if (!currentUser || !isCurrentUserAdmin) {
    return (
        <>
            <PageHeader
                title="Stock Analysis"
                description="Analyze product performance to identify fast and slow-moving items."
            />
            <Alert variant="destructive" className="max-w-2xl mx-auto">
                <ShieldAlert className="h-4 w-4" />
                <AlertTitle>Access Denied</AlertTitle>
                <AlertDescription>
                Viewing stock analysis is restricted to Administrators.
                </AlertDescription>
            </Alert>
       </>
   );
 }
  return (
    <>
      <PageHeader
        title="Stock Analysis"
        description="Analyze product performance to identify fast and slow-moving items."
      />
      <AnalysisClient currentUser={currentUser} />
    </>
  );
}
