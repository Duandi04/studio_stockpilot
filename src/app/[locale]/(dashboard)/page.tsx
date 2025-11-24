
'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Boxes, Users, AlertTriangle } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { format, differenceInDays, addDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { StockMovementsChart } from './stock-movements-chart';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
} from '@/firebase';
import { collection, limit, orderBy, query } from 'firebase/firestore';
import type { Product, StockMovement, User } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useMemo, useContext, useEffect } from 'react';
import { UserContext } from '@/context/user-context';
import {useTranslations} from 'next-intl';
import { useToast } from '@/hooks/use-toast';


interface DashboardCardProps {
  title: string;
  value: string | number;
  description: string;
  icon: React.ElementType;
  iconClass?: string;
  isLoading: boolean;
}

function DashboardCard({
  title,
  value,
  description,
  icon: Icon,
  iconClass,
  isLoading,
}: DashboardCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className={cn('h-4 w-4 text-muted-foreground', iconClass)} />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <>
            <Skeleton className="h-8 w-1/4 mb-1" />
            <Skeleton className="h-3 w-3/4" />
          </>
        ) : (
          <>
            <div className="text-2xl font-bold">{value}</div>
            <p className="text-xs text-muted-foreground">{description}</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const t = useTranslations('Dashboard');
  const { currentUser } = useContext(UserContext);
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const canViewUsers = currentUser?.role === 'Admin' || currentUser?.role === 'Owner';
  const canViewMovements = currentUser?.role === 'Admin' || currentUser?.role === 'Owner' || currentUser?.role === 'Stock Manager';

  const productsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'products') : null),
    [firestore]
  );
  const { data: products, isLoading: productsLoading } =
    useCollection<Product>(productsQuery);

  const allUsersQuery = useMemoFirebase(
    () => (firestore && canViewUsers ? collection(firestore, 'users') : null),
    [firestore, canViewUsers]
  );
  const { data: allUsers, isLoading: areAllUsersLoading } = useCollection<User>(allUsersQuery);

  const allMovementsQuery = useMemoFirebase(
    () =>
      firestore && canViewMovements
        ? query(collection(firestore, "stock_movements"))
        : null,
    [firestore, canViewMovements]
  );
  const { data: allStockMovements, isLoading: allMovementsLoading } = useCollection<StockMovement>(allMovementsQuery);

  const stockMovementsQuery = useMemoFirebase(
    () =>
      firestore && canViewMovements
        ? query(
            collection(firestore, 'stock_movements'),
            orderBy('date', 'desc'),
            limit(5)
          )
        : null,
    [firestore, canViewMovements]
  );
  const { data: stockMovements, isLoading: movementsLoading } = useCollection<StockMovement>(stockMovementsQuery);
  
  const productStockLevels = useMemo(() => {
    if (!allStockMovements) return new Map<string, number>();
    const levels = new Map<string, number>();
    allStockMovements.forEach(m => {
        const currentStock = levels.get(m.productId) || 0;
        if (m.type === 'incoming') {
            levels.set(m.productId, currentStock + m.quantity);
        } else {
            levels.set(m.productId, currentStock - m.quantity);
        }
    });
    return levels;
  }, [allStockMovements]);
  

  const lowStockProducts =
    products?.filter((p) => (productStockLevels.get(p.id) || 0) < p.safetyStock).length ?? 0;

  useEffect(() => {
    if (allStockMovements && products && canViewMovements) {
      const thirtyDaysFromNow = addDays(new Date(), 30);
      const expiringBatches = new Set<string>();

      const batchQuantities = allStockMovements.reduce((acc, m) => {
        if (!acc[m.batchId]) {
          acc[m.batchId] = { remaining: 0, expiry: m.expiryDate, productId: m.productId };
        }
        if (m.type === 'incoming') {
          acc[m.batchId].remaining += m.quantity;
        } else {
          acc[m.batchId].remaining -= m.quantity;
        }
        return acc;
      }, {} as Record<string, { remaining: number; expiry?: Date, productId: string }>);

      Object.values(batchQuantities).forEach(batch => {
        const expiryDate = (batch.expiry as any)?.toDate();
        if (expiryDate && expiryDate <= thirtyDaysFromNow && batch.remaining > 0) {
            const productName = products.find(p => p.id === batch.productId)?.name || "Unknown Product";
            expiringBatches.add(productName);
        }
      });
      
      if (expiringBatches.size > 0) {
        toast({
          variant: "destructive",
          title: "Expiry Alert",
          description: `The following products have batches expiring soon: ${Array.from(expiringBatches).join(", ")}.`,
        });
      }
    }
  }, [allStockMovements, products, canViewMovements, toast]);


  const isLoading = productsLoading || movementsLoading || (canViewUsers && areAllUsersLoading) || allMovementsLoading;
  const isUserCardLoading = canViewUsers ? areAllUsersLoading : false;
  const recentTransactions = stockMovements?.slice(0, 5) || [];


  return (
    <>
      <PageHeader
        title={t('welcome', {firstName: currentUser?.firstName || 'User'})}
        description={t('snapshot')}
      />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <DashboardCard
          title={t('total_products')}
          value={products?.length ?? 0}
          description={t('total_products_desc')}
          icon={Boxes}
          isLoading={productsLoading}
        />
        <DashboardCard
          title={t('low_stock_alerts')}
          value={lowStockProducts}
          description={t('low_stock_alerts_desc')}
          icon={AlertTriangle}
          iconClass="text-destructive"
          isLoading={productsLoading || allMovementsLoading}
        />
        {canViewUsers && (
            <DashboardCard
                title={t('total_users')}
                value={allUsers ? allUsers.length : 0}
                description={t('total_users_desc')}
                icon={Users}
                isLoading={isUserCardLoading}
            />
        )}
      </div>
      <div className="grid gap-4 mt-6 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>{t('movements_overview')}</CardTitle>
            <CardDescription>
              {canViewMovements ? t('movements_desc') : t('movements_desc_na')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {canViewMovements ? (
               <StockMovementsChart />
            ) : (
              <div className="h-[300px] flex items-center justify-center text-center text-muted-foreground">
                <p>{t('admin_required')}</p>
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>{t('recent_transactions')}</CardTitle>
            <CardDescription>
              {canViewMovements ? t('recent_transactions_desc') : t('recent_transactions_desc_na')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!canViewMovements ? (
               <div className="h-[200px] flex items-center justify-center text-center text-muted-foreground">
                <p>{t('admin_required')}</p>
              </div>
            ) : isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : recentTransactions.length === 0 ? (
                <div className="h-[200px] flex items-center justify-center text-center text-muted-foreground">
                    <p>{t('no_recent_transactions')}</p>
                </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('product')}</TableHead>
                    <TableHead className="text-center">{t('type')}</TableHead>
                    <TableHead className="text-right">{t('quantity')}</TableHead>
                    <TableHead className="text-right">{t('date')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentTransactions.map((movement) => {
                    const product = products?.find(
                      (p) => p.id === movement.productId
                    );
                    const movementDate = (movement.date as any)?.toDate();
                    return (
                      <TableRow key={movement.id}>
                        <TableCell className="font-medium">
                          {product?.name ?? 'Unknown Product'}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge
                            variant="outline"
                            className={cn(
                              movement.type === 'incoming'
                                ? 'text-accent border-accent'
                                : 'text-destructive border-destructive'
                            )}
                          >
                            {movement.type.toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {movement.quantity}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {movementDate ? format(
                            movementDate,
                            'PP'
                          ) : 'N/A'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
