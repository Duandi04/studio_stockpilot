'use client';

import { PageHeader } from '@/components/page-header';
import { ProductForm } from './product-form';
import { ProductsClient } from './products-client';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
} from '@/firebase';
import { collection, collectionGroup, query, where } from 'firebase/firestore';
import type { Product, IncomingStock } from '@/lib/types';
import { useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export default function ProductsPage() {
  const firestore = useFirestore();

  const productsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'products') : null),
    [firestore]
  );
  const { data: products, isLoading: productsLoading } =
    useCollection<Product>(productsQuery);

  const batchesQuery = useMemoFirebase(
    () => (firestore ? collectionGroup(firestore, 'incoming_stock') : null),
    [firestore]
  );

  const { data: batches, isLoading: batchesLoading } =
    useCollection<IncomingStock>(batchesQuery);

  const isLoading = productsLoading || (products && products.length > 0 && batchesLoading);


  return (
    <>
      <PageHeader
        title="Products"
        description="Manage your products and view their inventory levels."
      >
        <ProductForm />
      </PageHeader>
       {isLoading ? (
        <Skeleton className="h-[400px] w-full" />
      ) : (
        <ProductsClient products={products ?? []} batches={batches ?? []} />
      )}
    </>
  );
}
