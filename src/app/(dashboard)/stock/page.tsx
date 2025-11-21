import { PageHeader } from "@/components/page-header";
import { StockClient } from "./stock-client";

export default function StockMovementsPage() {
  return (
    <>
      <PageHeader
        title="Stock Movements"
        description="Record incoming and outgoing stock batches, and view transaction history."
      />
      <StockClient />
    </>
  );
}
