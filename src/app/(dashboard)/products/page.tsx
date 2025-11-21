import { PageHeader } from "@/components/page-header";
import { products, productBatches } from "@/lib/data";
import { ProductForm } from "./product-form";
import { ProductsClient } from "./products-client";

export default function ProductsPage() {
  return (
    <>
      <PageHeader
        title="Products"
        description="Manage your products and view their inventory levels."
      >
        <ProductForm />
      </PageHeader>
      <ProductsClient products={products} batches={productBatches} />
    </>
  );
}
