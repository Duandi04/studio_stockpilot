
'use client';

import { useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { Product, StockMovement, BatchSummary } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, Clock } from 'lucide-react';
import { differenceInDays } from 'date-fns';
import { useTranslations } from 'next-intl';

const EXPIRY_THRESHOLD_DAYS = 30;

export function NotificationsClient() {
  const t = useTranslations('NotificationsPage');
  const firestore = useFirestore();

  const productsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'products') : null),
    [firestore]
  );
  const { data: products, isLoading: productsLoading } =
    useCollection<Product>(productsQuery);

  const movementsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'stock_movements') : null),
    [firestore]
  );
  const { data: movements, isLoading: movementsLoading } =
    useCollection<StockMovement>(movementsQuery);

  const stockLevels = useMemo(() => {
    const levels = new Map<string, number>();
    if (!movements) return levels;

    movements.forEach((m) => {
      const currentStock = levels.get(m.productId) || 0;
      if (m.type === 'incoming') {
        levels.set(m.productId, currentStock + m.quantity);
      } else {
        levels.set(m.productId, currentStock - m.quantity);
      }
    });
    return levels;
  }, [movements]);
  
  const batchSummaries: BatchSummary[] = useMemo(() => {
    if (!movements) return [];
  
    const batchesMap = new Map<string, BatchSummary>();
  
    const sortedMovements = [...movements]
      .filter(m => m.date)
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
        const batch = batchesMap.get(movement.batchId);
        if (batch) {
          batch.remainingQuantity -= movement.quantity;
        }
      }
    }
    return Array.from(batchesMap.values());
  }, [movements]);

  const lowStockNotifications = useMemo(() => {
    if (!products) return [];
    return products
      .map((p) => ({
        product: p,
        stockLevel: stockLevels.get(p.id) || 0,
      }))
      .filter((item) => item.stockLevel < item.product.safetyStock);
  }, [products, stockLevels]);

  const expiringNotifications = useMemo(() => {
    if (!batchSummaries || !products) return [];
    const productMap = new Map(products.map(p => [p.id, p]));

    return batchSummaries
      .filter((batch) => {
        if (!batch.expiryDate || batch.remainingQuantity <= 0) return false;
        const daysToExpiry = differenceInDays(batch.expiryDate, new Date());
        return daysToExpiry > 0 && daysToExpiry <= EXPIRY_THRESHOLD_DAYS;
      })
      .map((batch) => ({
        product: productMap.get(batch.productId),
        batch: batch,
        daysToExpiry: differenceInDays(batch.expiryDate!, new Date()),
      }))
      .sort((a, b) => a.daysToExpiry - b.daysToExpiry);
  }, [batchSummaries, products]);

  const isLoading = productsLoading || movementsLoading;

  if (isLoading) {
    return (
      <div className="grid md:grid-cols-2 gap-6">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const hasNoNotifications = lowStockNotifications.length === 0 && expiringNotifications.length === 0;

  if (hasNoNotifications) {
      return (
          <div className="text-center py-16">
              <h2 className="text-xl font-semibold">{t('all_clear_title')}</h2>
              <p className="text-muted-foreground mt-2">{t('all_clear_desc')}</p>
          </div>
      )
  }

  return (
    <div className="grid md:grid-cols-2 gap-6 items-start">
      <Card>
        <CardHeader>
          <CardTitle>{t('low_stock_title')}</CardTitle>
          <CardDescription>
            {t('low_stock_desc')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {lowStockNotifications.length > 0 ? (
            <div className="space-y-4">
              {lowStockNotifications.map((item) => (
                <Alert key={item.product.id}>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>{item.product.name}</AlertTitle>
                  <AlertDescription>
                    {t('low_stock_item_desc', {
                      stock: item.stockLevel,
                      unit: item.product.unit,
                      safetyStock: item.product.safetyStock
                    })}
                  </AlertDescription>
                </Alert>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t('no_low_stock')}
            </p>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('expiring_title')}</CardTitle>
          <CardDescription>
            {t('expiring_desc', { days: EXPIRY_THRESHOLD_DAYS })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {expiringNotifications.length > 0 ? (
            <div className="space-y-4">
              {expiringNotifications.map((item) => (
                <Alert key={item.batch.id} variant="destructive">
                  <Clock className="h-4 w-4" />
                  <AlertTitle>{item.product?.name}</AlertTitle>
                  <AlertDescription>
                    {t('expiring_item_desc', {
                      quantity: item.batch.remainingQuantity,
                      unit: item.product?.unit || '',
                      days: item.daysToExpiry
                    })}
                  </AlertDescription>
                </Alert>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t('no_expiring_items')}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
