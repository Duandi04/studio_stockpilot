
"use client";

import { useMemo, useContext } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCollection, useFirestore, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import type { Product, StockMovement } from "@/lib/types";
import { Skeleton } from "@/components/ui/skeleton";
import { UserContext } from "@/context/user-context";
import { useTranslations } from "next-intl";

// Define a simple threshold for classification
const FAST_MOVING_THRESHOLD = 5; // More than 5 "outgoing" movements

type AnalyzedProduct = Product & {
  movementCount: number;
  status: "Fast-Moving" | "Slow-Moving";
};

export function AnalysisClient() {
  const t = useTranslations("AnalysisPage");
  const { currentUser } = useContext(UserContext);
  const firestore = useFirestore();
  const isCurrentUserAdmin = currentUser?.role === 'Admin';

  const productsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, "products") : null),
    [firestore]
  );
  const { data: products, isLoading: productsLoading } =
    useCollection<Product>(productsQuery);

  const stockMovementsQuery = useMemoFirebase(
    () => (firestore && isCurrentUserAdmin ? collection(firestore, "stock_movements") : null),
    [firestore, isCurrentUserAdmin]
  );
  const { data: stockMovements, isLoading: movementsLoading } =
    useCollection<StockMovement>(stockMovementsQuery);

  const analyzedProducts = useMemo(() => {
    if (!products || !stockMovements) return [];

    return products.map((product) => {
      const outgoingMovements = stockMovements.filter(
        (m) => m.productId === product.id && m.type === 'outgoing'
      );
      
      const movementCount = outgoingMovements.reduce((acc, m) => acc + m.quantity, 0);

      const status =
        movementCount >= FAST_MOVING_THRESHOLD ? "Fast-Moving" : "Slow-Moving";

      return {
        ...product,
        movementCount,
        status,
      };
    });
  }, [products, stockMovements]);

  const isLoading = productsLoading || (isCurrentUserAdmin && movementsLoading);

  if (isLoading) {
    return (
        <div className="grid md:grid-cols-2 gap-6">
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-4 w-3/4" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-40 w-full" />
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-4 w-3/4" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-40 w-full" />
                </CardContent>
            </Card>
        </div>
    )
  }

  const fastMoving = analyzedProducts.filter((p) => p.status === "Fast-Moving");
  const slowMoving = analyzedProducts.filter((p) => p.status === "Slow-Moving");

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('fast_moving_title')}</CardTitle>
          <CardDescription>{t('fast_moving_desc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <ProductTable products={fastMoving} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('slow_moving_title')}</CardTitle>
          <CardDescription>
            {t('slow_moving_desc')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProductTable products={slowMoving} />
        </CardContent>
      </Card>
    </div>
  );
}

function ProductTable({ products }: { products: AnalyzedProduct[] }) {
  const t = useTranslations("AnalysisPage");
  if (products.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {t('no_products')}
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('table_product')}</TableHead>
          <TableHead className="text-right">{t('table_units_sold')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((product) => (
          <TableRow key={product.id}>
            <TableCell>
              <div className="font-medium">{product.name}</div>
            </TableCell>
            <TableCell className="text-right">{product.movementCount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
