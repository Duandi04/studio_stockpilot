
'use client';

import { PageHeader } from '@/components/page-header';
import { StockClient } from './stock-client';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
} from '@/firebase';
import { collection, orderBy, query } from 'firebase/firestore';
import type { Product, StockMovement, BatchSummary } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useMemo, useContext } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ShieldAlert } from 'lucide-react';
import { UserContext } from '@/context/user-context';


export default function StockMovementsPage() {
  const { currentUser } = useContext(UserContext);
  const firestore = useFirestore();
  
  const isCurrentUserAdmin = currentUser?.role === 'Admin';
  
  const productsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'products') : null),
    [firestore]
  );
  const { data: products, isLoading: productsLoading } =
    useCollection<Product>(productsQuery);

  const stockMovementsQuery = useMemoFirebase(
    () => (firestore && isCurrentUserAdmin ? query(collection(firestore, 'stock_movements'), orderBy('date', 'desc')) : null),
    [firestore, isCurrentUserAdmin]
  );
  const { data: stockMovements, isLoading: movementsLoading } =
    useCollection<StockMovement>(stockMovementsQuery);

 const batchSummaries: BatchSummary[] = useMemo(() => {
    if (!stockMovements) return [];
    
    const batches = new Map<string, BatchSummary>();

    // Filter out movements with null dates (pending server timestamp) before sorting
    const sortedMovements = [...stockMovements]
      .filter(m => m.date) 
      .sort((a,b) => (a.date as any).toDate() - (b.date as any).toDate());

    for (const movement of sortedMovements) {
        // Double-check for date existence before processing
        if (!movement.date) continue;

        if (movement.type === 'incoming') {
            batches.set(movement.batchId, {
                id: movement.batchId,
                productId: movement.productId,
                initialQuantity: movement.quantity,
                remainingQuantity: movement.quantity, // Start with full amount
                receivedDate: (movement.date as any).toDate(),
                productionDate: (movement.productionDate as any)?.toDate(),
                expiryDate: (movement.expiryDate as any)?.toDate(),
            });
        } else if (movement.type === 'outgoing') {
            // In a FIFO (First-In, First-Out) system, you'd find the oldest batch for this product
            // with remaining stock. For this simplified batchId system, we assume the outgoing
            // movement correctly references the intended batch.
            const batch = batches.get(movement.batchId);
            if (batch) {
                batch.remainingQuantity -= movement.quantity;
            }
        }
    }
    // Return summaries sorted by most recent receive date
    return Array.from(batches.values()).sort((a,b) => b.receivedDate.getTime() - a.receivedDate.getTime());

  }, [stockMovements]);

  const isLoading = productsLoading || (isCurrentUserAdmin && movementsLoading);
  
  if (!currentUser) {
    return (
      <div className="container mx-auto p-4 sm:p-6">
        <PageHeader
            title="Stock Movements"
            description="Record incoming and outgoing stock batches, and view transaction history."
        />
        <Skeleton className="h-[600px] w-full" />
      </div>
    )
  }

  if (!isCurrentUserAdmin) {
    return (
     <div className="container mx-auto p-4 sm:p-6">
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
     </div>
   );
 }

  if (isLoading) {
    return (
      <div className="container mx-auto p-4 sm:p-6">
        <PageHeader
          title="Stock Movements"
          description="Record incoming and outgoing stock batches, and view transaction history."
        />
        <Skeleton className="h-[600px] w-full" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 sm:p-6">
        <PageHeader
            title="Stock Movements"
            description="Record incoming and outgoing stock batches, and view transaction history."
        />
        <StockClient
            products={products ?? []}
            batches={batchSummaries ?? []}
            movements={stockMovements ?? []}
        />
      </div>
  );
}
