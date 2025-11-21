
"use client";

import { useMemo } from "react";
import Image from "next/image";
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
import { collection, collectionGroup } from "firebase/firestore";
import type { Product, OutgoingStock, User } from "@/lib/types";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";


// Define a simple threshold for classification
const FAST_MOVING_THRESHOLD = 5; // More than 5 "out" movements

type ProductWithMovement = Product & {
  movementCount: number;
  status: "Fast-Moving" | "Slow-Moving";
};

interface AnalysisClientProps {
    currentUser: User | null;
}

export function AnalysisClient({ currentUser }: AnalysisClientProps) {
  const firestore = useFirestore();
  const isCurrentUserAdmin = currentUser?.role === 'Admin';

  const productsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, "products") : null),
    [firestore]
  );
  const { data: products, isLoading: productsLoading } =
    useCollection<Product>(productsQuery);

  const outgoingStockQuery = useMemoFirebase(
    () => (firestore && isCurrentUserAdmin ? collectionGroup(firestore, "outgoing_stock") : null),
    [firestore, isCurrentUserAdmin]
  );
  const { data: stockMovements, isLoading: movementsLoading } =
    useCollection<OutgoingStock>(outgoingStockQuery);

  const analyzedProducts = useMemo(() => {
    if (!products || !stockMovements || !isCurrentUserAdmin) return [];

    return products.map((product) => {
      const movementCount = stockMovements.filter(
        (m) => m.productId === product.id
      ).length;

      const status =
        movementCount >= FAST_MOVING_THRESHOLD ? "Fast-Moving" : "Slow-Moving";

      return {
        ...product,
        movementCount,
        status,
      };
    });
  }, [products, stockMovements, isCurrentUserAdmin]);

  const isLoading = productsLoading || movementsLoading;

  if (isLoading && isCurrentUserAdmin) {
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
  
  if (!isCurrentUserAdmin) {
    return (
       <Alert variant="destructive" className="max-w-2xl mx-auto">
         <ShieldAlert className="h-4 w-4" />
         <AlertTitle>Access Denied</AlertTitle>
         <AlertDescription>
           Viewing stock analysis is restricted to Administrators.
         </AlertDescription>
       </Alert>
   );
 }


  const fastMoving = analyzedProducts.filter((p) => p.status === "Fast-Moving");
  const slowMoving = analyzedProducts.filter((p) => p.status === "Slow-Moving");

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Fast-Moving Stock</CardTitle>
          <CardDescription>Products with high turnover rates.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProductTable products={fastMoving} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Slow-Moving Stock</CardTitle>
          <CardDescription>
            Products with low turnover rates. Consider markdowns or promotions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProductTable products={slowMoving} />
        </CardContent>
      </Card>
    </div>
  );
}

function ProductTable({ products }: { products: ProductWithMovement[] }) {
  if (products.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No products in this category.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead className="text-right">Transactions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((product) => (
          <TableRow key={product.id}>
            <TableCell>
              <div className="flex items-center gap-4">
                <Image
                  alt={product.name}
                  className="aspect-square rounded-md object-cover"
                  height="40"
                  src={product.imageUrl}
                  width="40"
                  data-ai-hint={product.imageHint}
                />
                <div className="font-medium">{product.name}</div>
              </div>
            </TableCell>
            <TableCell className="text-right">{product.movementCount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
