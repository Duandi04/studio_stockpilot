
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
  useDoc,
  useFirestore,
  useMemoFirebase,
  useUser,
} from '@/firebase';
import { collection, limit, orderBy, query, doc, collectionGroup } from 'firebase/firestore';
import type { Product, StockMovement, User } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useMemo } from 'react';

function DashboardCard({
  title,
  value,
  description,
  icon: Icon,
  iconClass,
  isLoading,
}: {
  title: string;
  value: string | number;
  description: string;
  icon: React.ElementType;
  iconClass?: string;
  isLoading: boolean;
}) {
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
  const firestore = useFirestore();
  const { user: authUser, isUserLoading: isAuthUserLoading } = useUser();

  const productsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'products') : null),
    [firestore]
  );
  const { data: products, isLoading: productsLoading } =
    useCollection<Product>(productsQuery);

  const currentUserDocRef = useMemoFirebase(
    () => (firestore && authUser?.uid ? doc(firestore, 'users', authUser.uid) : null),
    [firestore, authUser]
  );
  const { data: currentUser, isLoading: isCurrentUserLoading } = useDoc<User>(currentUserDocRef);
  const isCurrentUserAdmin = currentUser?.role === 'Admin';

  const allUsersQuery = useMemoFirebase(
    () => (firestore && isCurrentUserAdmin ? collection(firestore, 'users') : null),
    [firestore, isCurrentUserAdmin]
  );
  const { data: allUsers, isLoading: areAllUsersLoading } = useCollection<User>(allUsersQuery);

  // IMPORTANT: collectionGroup queries are expensive and should be protected by security rules.
  // We only run these queries if the user is an admin.
  const incomingMovementsQuery = useMemoFirebase(
    () =>
      firestore && isCurrentUserAdmin
        ? query(
            collectionGroup(firestore, 'incoming_stock'),
            orderBy('receivedDate', 'desc'),
            limit(5)
          )
        : null,
    [firestore, isCurrentUserAdmin]
  );
  const { data: incomingMovements, isLoading: incomingLoading } = useCollection<StockMovement>(incomingMovementsQuery);

  const outgoingMovementsQuery = useMemoFirebase(
    () =>
      firestore && isCurrentUserAdmin
        ? query(
            collectionGroup(firestore, 'outgoing_stock'),
            orderBy('shippedDate', 'desc'),
            limit(5)
          )
        : null,
    [firestore, isCurrentUserAdmin]
  );
  const { data: outgoingMovements, isLoading: outgoingLoading } = useCollection<StockMovement>(outgoingMovementsQuery);


  const stockMovements = useMemo(() => {
    if (!isCurrentUserAdmin || !incomingMovements || !outgoingMovements) return [];
    
    const combined = [
        ...incomingMovements.map(m => ({ ...m, type: 'in' as const, date: m.receivedDate })),
        ...outgoingMovements.map(m => ({ ...m, type: 'out' as const, date: m.shippedDate })),
    ];
    
    combined.sort((a, b) => ((b.date as any)?.toDate() ?? new Date(0)) - ((a.date as any)?.toDate() ?? new Date(0)));

    return combined.slice(0, 5);

  }, [isCurrentUserAdmin, incomingMovements, outgoingMovements]);


  const lowStockProducts =
    products?.filter((p) => p.stockLevel < p.safetyStock).length ?? 0;

  const isLoading = productsLoading || isCurrentUserLoading || (isCurrentUserAdmin && (incomingLoading || outgoingLoading));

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
          isLoading={productsLoading}
        />
        <DashboardCard
          title="Total Users"
          value={isCurrentUserAdmin ? (allUsers?.length ?? 0) : 'N/A'}
          description={isCurrentUserAdmin ? "Active users in the system" : "Admin view only"}
          icon={Users}
          isLoading={isCurrentUserAdmin ? areAllUsersLoading : false}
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
               isLoading ? (
                <Skeleton className="h-[300px]" />
              ) : (
                <StockMovementsChart />
              )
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
            ) : stockMovements.length === 0 ? (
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
                  {stockMovements?.map((movement) => {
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
                              movement.type === 'in'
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
