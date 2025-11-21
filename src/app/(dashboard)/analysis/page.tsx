
'use client';
import { PageHeader } from "@/components/page-header";
import { AnalysisClient } from "./analysis-client";
import type { User } from '@/lib/types';

interface AnalysisPageProps {
  currentUser: User | null;
}

export default function AnalysisPage({ currentUser }: AnalysisPageProps) {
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
