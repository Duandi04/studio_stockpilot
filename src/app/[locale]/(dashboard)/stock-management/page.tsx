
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
import { useTranslations } from 'next-intl';

export default function StockMovementsPage() {
  const t = useTranslations("StockManagementPage");
  const { currentUser } = useContext(UserContext);
  const firestore = useFirestore();
  
  const canViewStockManagement = currentUser?.role === 'Admin' || currentUser?.role === 'Owner' || currentUser?.role === 'Stock Manager';
  
  const productsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'products') : null),
    [firestore]
  );
  const { data: products, isLoading: productsLoading } =
    useCollection<Product>(productsQuery);

  const stockMovementsQuery = useMemoFirebase(
    () => (firestore && canViewStockManagement ? query(collection(firestore, 'stock_movements'), orderBy('date', 'desc')) : null),
    [firestore, canViewStockManagement]
  );
  const { data: stockMovements, isLoading: movementsLoading } =
    useCollection<StockMovement>(stockMovementsQuery);

 const batchSummaries: BatchSummary[] = useMemo(() => {
    if (!stockMovements) return [];
    
    const batches = new Map<string, BatchSummary>();

    const sortedMovements = [...stockMovements]
      .filter(m => m.date) 
      .sort((a,b) => (a.date as any).toDate() - (b.date as any).toDate());

    for (const movement of sortedMovements) {
        if (!movement.date) continue;

        if (movement.type === 'incoming') {
            batches.set(movement.batchId, {
                id: movement.batchId,
                productId: movement.productId,
                initialQuantity: movement.quantity,
                remainingQuantity: movement.quantity, 
                receivedDate: (movement.date as any).toDate(),
                productionDate: (movement.productionDate as any)?.toDate(),
                expiryDate: (movement.expiryDate as any)?.toDate(),
            });
        } else if (movement.type === 'outgoing') {
            const batch = batches.get(movement.batchId);
            if (batch) {
                batch.remainingQuantity -= movement.quantity;
            }
        }
    }
    return Array.from(batches.values()).sort((a,b) => b.receivedDate.getTime() - a.receivedDate.getTime());

  }, [stockMovements]);

  const isLoading = productsLoading || (canViewStockManagement && movementsLoading);
  
  if (!currentUser) {
    return (
      <div className="container mx-auto p-4 sm:p-6">
        <PageHeader
            title={t('title')}
            description={t('description')}
        />
        <Skeleton className="h-[600px] w-full" />
      </div>
    )
  }

  if (!canViewStockManagement) {
    return (
     <div className="container mx-auto p-4 sm:p-6">
       <PageHeader
         title={t('title')}
         description={t('description')}
       />
       <Alert variant="destructive" className="max-w-2xl mx-auto">
         <ShieldAlert className="h-4 w-4" />
         <AlertTitle>{t('access_denied_title')}</AlertTitle>
         <AlertDescription>
           {t('access_denied_desc_view')}
         </AlertDescription>
       </Alert>
     </div>
   );
 }

  if (isLoading) {
    return (
      <div className="container mx-auto p-4 sm:p-6">
        <PageHeader
          title={t('title')}
          description={t('description')}
        />
        <Skeleton className="h-[600px] w-full" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 sm:p-6">
        <PageHeader
            title={t('title')}
            description={t('description')}
        />
        <StockClient
            products={products ?? []}
            batches={batchSummaries ?? []}
            movements={stockMovements ?? []}
        />
      </div>
  );
}
