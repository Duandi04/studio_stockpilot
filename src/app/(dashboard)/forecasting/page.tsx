import { PageHeader } from "@/components/page-header";
import { ForecastingClient } from "./forecasting-client";

export default function ForecastingPage() {
  return (
    <>
      <PageHeader
        title="Stock Forecasting"
        description="Predict future stock availability using AI-powered trend analysis."
      />
      <ForecastingClient />
    </>
  );
}
