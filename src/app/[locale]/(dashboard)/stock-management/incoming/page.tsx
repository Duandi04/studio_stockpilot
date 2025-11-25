
'use client';

import { PageHeader } from '@/components/page-header';
import { IncomingClient } from './incoming-client';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
} from '@/firebase';
import { collection, orderBy, query } from 'firebase/firestore';
import type { Product, StockMovement } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useContext } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ShieldAlert } from 'lucide-react';
import { UserContext } from '@/context/user-context';
import { useTranslations } from 'next-intl';

export default function IncomingStockPage() {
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

  const isLoading = productsLoading || (canViewStockManagement && movementsLoading);
  
  if (!currentUser) {
    return (
      <div className="container mx-auto p-4 sm:p-6">
        <PageHeader
            title={t('incoming_title')}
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
         title={t('incoming_title')}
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
          title={t('incoming_title')}
          description={t('description')}
        />
        <Skeleton className="h-[600px] w-full" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 sm:p-6">
        <PageHeader
            title={t('incoming_title')}
            description={t('description')}
        />
        <IncomingClient
            products={products ?? []}
            movements={stockMovements?.filter(m => m.type === 'incoming') ?? []}
        />
      </div>
  );
}
