
'use client';
import { PageHeader } from "@/components/page-header";
import { AnalysisClient } from "./analysis-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";
import { useContext } from 'react';
import { UserContext } from '@/context/user-context';
import { Skeleton } from "@/components/ui/skeleton";

export default function AnalysisPage() {
    const { currentUser } = useContext(UserContext);

    if (!currentUser) {
      return (
        <>
            <PageHeader
                title="Stock Analysis"
                description="Analyze product performance to identify fast and slow-moving items."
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
