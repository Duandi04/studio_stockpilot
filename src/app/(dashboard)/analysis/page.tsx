import { PageHeader } from "@/components/page-header";
import { AnalysisClient } from "./analysis-client";

export default function AnalysisPage() {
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
