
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
import { format } from 'date-fns';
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
import { useMemo, useContext } from 'react';
import { UserContext } from '@/context/user-context';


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
  const { currentUser } = useContext(UserContext);
  const firestore = useFirestore();
  const isCurrentUserAdmin = currentUser?.role === 'Admin';

  const productsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'products') : null),
    [firestore]
  );
  const { data: products, isLoading: productsLoading } =
    useCollection<Product>(productsQuery);

  const allUsersQuery = useMemoFirebase(
    () => (firestore && isCurrentUserAdmin ? collection(firestore, 'users') : null),
    [firestore, isCurrentUserAdmin]
  );
  const { data: allUsers, isLoading: areAllUsersLoading } = useCollection<User>(allUsersQuery);

  const stockMovementsQuery = useMemoFirebase(
    () =>
      firestore
        ? query(
            collection(firestore, 'stock_movements'),
            orderBy('date', 'desc'),
            isCurrentUserAdmin ? limit(5) : undefined
          )
        : null,
    [firestore, isCurrentUserAdmin]
  );
  const { data: stockMovements, isLoading: movementsLoading } = useCollection<StockMovement>(stockMovementsQuery);

  const productStockLevels = useMemo(() => {
    if (!stockMovements) return new Map<string, number>();
    const levels = new Map<string, number>();
    stockMovements.forEach(m => {
        const currentStock = levels.get(m.productId) || 0;
        if (m.type === 'incoming') {
            levels.set(m.productId, currentStock + m.quantity);
        } else {
            levels.set(m.productId, currentStock - m.quantity);
        }
    });
    return levels;
  }, [stockMovements]);
  

  const lowStockProducts =
    products?.filter((p) => (productStockLevels.get(p.id) || 0) < p.safetyStock).length ?? 0;

  const isLoading = productsLoading || movementsLoading || (isCurrentUserAdmin && areAllUsersLoading);
  const isUserCardLoading = isCurrentUserAdmin ? areAllUsersLoading : false;
  const recentTransactions = stockMovements?.slice(0, 5) || [];


  return (
    <>
      <PageHeader
        title={`Welcome, ${currentUser?.firstName || 'User'}`}
        description="Here's a snapshot of your inventory."
      />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <DashboardCard
          title="Total Products"
          value={products?.length ?? 0}
          description="Unique products in inventory"
          icon={Boxes}
          isLoading={productsLoading}
        />
        <DashboardCard
          title="Low Stock Alerts"
          value={lowStockProducts}
          description="Items below safety stock level"
          icon={AlertTriangle}
          iconClass="text-destructive"
          isLoading={productsLoading || movementsLoading}
        />
        <DashboardCard
          title="Total Users"
          value={isCurrentUserAdmin && allUsers ? allUsers.length : 'N/A'}
          description={isCurrentUserAdmin ? "Active users in the system" : "Admin view only"}
          icon={Users}
          isLoading={isUserCardLoading}
        />
      </div>
      <div className="grid gap-4 mt-6 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Stock Movements Overview</CardTitle>
            <CardDescription>
              {isCurrentUserAdmin ? "Incoming vs. Outgoing stock for the last 6 months." : "Detailed analytics available for admin users."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isCurrentUserAdmin ? (
               <StockMovementsChart />
            ) : (
              <div className="h-[300px] flex items-center justify-center text-center text-muted-foreground">
                <p>Admin access required to view stock movement analytics.</p>
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>
              {isCurrentUserAdmin ? "A log of the most recent stock movements." : "Admin access required to view transactions."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!isCurrentUserAdmin ? (
               <div className="h-[200px] flex items-center justify-center text-center text-muted-foreground">
                <p>Admin access required to view transaction history.</p>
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
                    <p>No recent transactions found.</p>
                </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead className="text-center">Type</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Date</TableHead>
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
