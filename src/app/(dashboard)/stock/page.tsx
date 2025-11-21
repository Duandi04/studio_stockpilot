'use client';

import { PageHeader } from '@/components/page-header';
import { StockClient } from './stock-client';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
} from '@/firebase';
import { collection, collectionGroup, orderBy, query } from 'firebase/firestore';
import type { Product, IncomingStock, OutgoingStock } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useMemo } from 'react';

export default function StockMovementsPage() {
  const firestore = useFirestore();

  const productsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'products') : null),
    [firestore]
  );
  const { data: products, isLoading: productsLoading } =
    useCollection<Product>(productsQuery);

  const incomingStockQuery = useMemoFirebase(
    () => (firestore ? collectionGroup(firestore, 'incoming_stock') : null),
    [firestore]
  );
  const { data: incomingStock, isLoading: incomingLoading } =
    useCollection<IncomingStock>(incomingStockQuery);
    
  const outgoingStockQuery = useMemoFirebase(
    () => (firestore ? collectionGroup(firestore, 'outgoing_stock') : null),
    [firestore]
  );
  const { data: outgoingStock, isLoading: outgoingLoading } =
    useCollection<OutgoingStock>(outgoingStockQuery);

  const allMovements = useMemo(() => {
    if (!incomingStock || !outgoingStock) return [];
    const incoming = incomingStock?.map(s => ({...s, type: 'in' as const, date: s.receivedDate })) || [];
    const outgoing = outgoingStock?.map(s => ({...s, type: 'out' as const, date: s.shippedDate })) || [];
    const combined = [...incoming, ...outgoing];
    combined.sort((a, b) => ((b.date as any)?.toDate() || 0) - ((a.date as any)?.toDate() || 0));
    return combined;
  }, [incomingStock, outgoingStock]);


  const isLoading = productsLoading || incomingLoading || outgoingLoading;

  return (
    <>
      <PageHeader
        title="Stock Movements"
        description="Record incoming and outgoing stock batches, and view transaction history."
      />
      {isLoading ? (
        <Skeleton className="h-[600px] w-full" />
      ) : (
        <StockClient
          products={products ?? []}
          productBatches={incomingStock ?? []}
          stockMovements={allMovements}
        />
      )}
    </>
  );
}
