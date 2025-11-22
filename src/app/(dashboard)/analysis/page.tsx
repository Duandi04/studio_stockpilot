
'use client';
import { PageHeader } from "@/components/page-header";
import { AnalysisClient } from "./analysis-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";
import { useContext } from 'react';
import { UserContext } from '@/context/user-context';

export default function AnalysisPage() {
    const { currentUser } = useContext(UserContext);

    if (!currentUser) {
      return null; // or a loading skeleton
    }

    // currentUser is guaranteed to be loaded by the layout
    const isCurrentUserAdmin = currentUser?.role === 'Admin';

    if (!isCurrentUserAdmin) {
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
      <AnalysisClient />
    </>
  );
}
