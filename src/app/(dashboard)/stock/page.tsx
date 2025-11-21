'use client';

import { PageHeader } from '@/components/page-header';
import { StockClient } from './stock-client';
import {
  useCollection,
  useDoc,
  useFirestore,
  useMemoFirebase,
  useUser,
} from '@/firebase';
import { collection, collectionGroup, orderBy, query, doc } from 'firebase/firestore';
import type { Product, IncomingStock, OutgoingStock, User } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useMemo } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ShieldAlert } from 'lucide-react';

export default function StockMovementsPage() {
  const firestore = useFirestore();
  const { user: authUser, isUserLoading: isAuthUserLoading } = useUser();

  const currentUserDocRef = useMemoFirebase(
    () => (firestore && authUser?.uid ? doc(firestore, 'users', authUser.uid) : null),
    [firestore, authUser]
  );
  const { data: currentUser, isLoading: isCurrentUserLoading } = useDoc<User>(currentUserDocRef);
  const isCurrentUserAdmin = currentUser?.role === 'Admin';
  
  const productsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'products') : null),
    [firestore]
  );
  const { data: products, isLoading: productsLoading } =
    useCollection<Product>(productsQuery);

  const incomingStockQuery = useMemoFirebase(
    () => (firestore && isCurrentUserAdmin ? collectionGroup(firestore, 'incoming_stock') : null),
    [firestore, isCurrentUserAdmin]
  );
  const { data: incomingStock, isLoading: incomingLoading } =
    useCollection<IncomingStock>(incomingStockQuery);
    
  const outgoingStockQuery = useMemoFirebase(
    () => (firestore && isCurrentUserAdmin ? collectionGroup(firestore, 'outgoing_stock') : null),
    [firestore, isCurrentUserAdmin]
  );
  const { data: outgoingStock, isLoading: outgoingLoading } =
    useCollection<OutgoingStock>(outgoingStockQuery);

  const allMovements = useMemo(() => {
    if (!isCurrentUserAdmin || !incomingStock || !outgoingStock) return [];
    const incoming = incomingStock?.map(s => ({...s, type: 'in' as const, date: s.receivedDate })) || [];
    const outgoing = outgoingStock?.map(s => ({...s, type: 'out' as const, date: s.shippedDate })) || [];
    const combined = [...incoming, ...outgoing];
    combined.sort((a, b) => ((b.date as any)?.toDate() || 0) - ((a.date as any)?.toDate() || 0));
    return combined;
  }, [isCurrentUserAdmin, incomingStock, outgoingStock]);

  const isLoading = isAuthUserLoading || isCurrentUserLoading || productsLoading || (isCurrentUserAdmin && (incomingLoading || outgoingLoading));

  if (isLoading) {
    return (
      <>
        <PageHeader
          title="Stock Movements"
          description="Record incoming and outgoing stock batches, and view transaction history."
        />
        <Skeleton className="h-[600px] w-full" />
      </>
    );
  }

  if (!isCurrentUserAdmin) {
     return (
      <>
        <PageHeader
          title="Stock Movements"
          description="Record incoming and outgoing stock batches, and view transaction history."
        />
        <Alert variant="destructive" className="max-w-2xl mx-auto">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            Viewing and managing global stock movements is restricted to Administrators.
          </AlertDescription>
        </Alert>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Stock Movements"
        description="Record incoming and outgoing stock batches, and view transaction history."
      />
      <StockClient
        products={products ?? []}
        productBatches={incomingStock ?? []}
        stockMovements={allMovements}
      />
    </>
  );
}
