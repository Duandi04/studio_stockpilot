
'use client';

import { useMemo, useContext } from 'react';
import {
  useFirestore,
  useCollection,
  useMemoFirebase,
} from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import type { Product, StockMovement, BatchSummary } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { UserContext } from '@/context/user-context';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { format, differenceInDays } from 'date-fns';
import { AlertCircle, Clock } from 'lucide-react';

export function ProductTransactionHistory({ product }: { product: Product }) {
  const firestore = useFirestore();
  const { currentUser } = useContext(UserContext);

  const canViewMovements = currentUser?.role === 'Admin' || currentUser?.role === 'Stock Manager';

  const movementsQuery = useMemoFirebase(
    () =>
      firestore && canViewMovements
        ? query(
            collection(firestore, "stock_movements"),
            where('productId', '==', product.id),
            orderBy('date', 'desc')
          )
        : null,
    [firestore, product.id, canViewMovements]
  );
  const { data: movements, isLoading } = useCollection<StockMovement>(movementsQuery);
  
  const batchSummaries: BatchSummary[] = useMemo(() => {
    if (!movements) return [];
  
    const batchesMap = new Map<string, BatchSummary>();
  
    // Process movements in chronological order to correctly calculate remaining stock
    const sortedMovements = [...movements]
      .filter(m => m.date) // Ensure date exists
      .sort((a, b) => {
        const dateA = (a.date as any)?.toDate();
        const dateB = (b.date as any)?.toDate();
        if (!dateA || !dateB) return 0;
        return dateA.getTime() - dateB.getTime();
    });
  
    for (const movement of sortedMovements) {
      if (!movement.batchId) continue;
      
      if (movement.type === 'incoming') {
        const existingBatch = batchesMap.get(movement.batchId) || {
          id: movement.batchId,
          productId: movement.productId,
          initialQuantity: 0,
          remainingQuantity: 0,
          receivedDate: (movement.date as any).toDate(),
          productionDate: (movement as any).productionDate?.toDate(),
          expiryDate: (movement as any).expiryDate?.toDate(),
        };
        existingBatch.initialQuantity += movement.quantity;
        existingBatch.remainingQuantity += movement.quantity;
        batchesMap.set(movement.batchId, existingBatch);

      } else { // outgoing
        // For outgoing, we need to find which batch it came from.
        // This simplified model assumes the movement's batchId correctly points to an incoming batch.
        const batch = batchesMap.get(movement.batchId);
        if (batch) {
          batch.remainingQuantity -= movement.quantity;
        }
      }
    }
  
    // Return summaries sorted by most recent receive date
    return Array.from(batchesMap.values()).sort(
      (a, b) => b.receivedDate.getTime() - a.receivedDate.getTime()
    );
  }, [movements]);


  return (
    <div className="p-4">
      <h4 className="text-sm font-semibold mb-2 ml-2">
        Batches for {product.name}
      </h4>
      {isLoading && (
        <div className="space-y-2 p-4">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      )}
      {!canViewMovements && (
        <p className="text-sm text-muted-foreground p-4 text-center">
          You do not have permission to view batch details.
        </p>
      )}
      {canViewMovements && !isLoading && (!batchSummaries || batchSummaries.length === 0) && (
         <p className="text-sm text-muted-foreground p-4 text-center">
          No batches found for this product.
        </p>
      )}
      {canViewMovements && !isLoading && batchSummaries && batchSummaries.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Batch ID</TableHead>
              <TableHead>Remaining Qty</TableHead>
              <TableHead>Received</TableHead>
              <TableHead>Production</TableHead>
              <TableHead>Expiry</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {batchSummaries.map((batch) => {
              if (!batch.expiryDate) return null;

              const daysToExpiry = differenceInDays(
                batch.expiryDate,
                new Date()
              );
              let expiryStatus: 'good' | 'soon' | 'near' | 'expired' =
                'good';
              if (daysToExpiry <= 0) expiryStatus = 'expired';
              else if (daysToExpiry <= 30) expiryStatus = 'soon';
              else if (daysToExpiry <= 90) expiryStatus = 'near';

              return (
                <TableRow key={batch.id}>
                  <TableCell className="font-mono text-xs">
                    {batch.id.substring(0, 8)}...
                  </TableCell>
                  <TableCell>
                    {batch.remainingQuantity} / {batch.initialQuantity} {product.unit}
                  </TableCell>
                  <TableCell>
                    {format(batch.receivedDate, 'PP')}
                  </TableCell>
                  <TableCell>
                    {batch.productionDate ? format(batch.productionDate, 'PP') : 'N/A'}
                  </TableCell>
                  <TableCell>
                    {format(batch.expiryDate, 'PP')}
                  </TableCell>
                  <TableCell>
                    {expiryStatus === 'expired' && (
                      <Badge variant="destructive">Expired</Badge>
                    )}
                    {expiryStatus === 'soon' && (
                      <Badge
                        variant="destructive"
                        className="bg-orange-500 text-white"
                      >
                        <AlertCircle className="mr-1 h-3 w-3" />
                        Expires in {daysToExpiry}d
                      </Badge>
                    )}
                    {expiryStatus === 'near' && (
                      <Badge
                        variant="secondary"
                        className="bg-yellow-400 text-black"
                      >
                        <Clock className="mr-1 h-3 w-3" />
                        Expires in {daysToExpiry}d
                      </Badge>
                    )}
                    {expiryStatus === 'good' && (
                      <Badge variant="outline">Good</Badge>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      ) : null}
    </div>
  );
}

    