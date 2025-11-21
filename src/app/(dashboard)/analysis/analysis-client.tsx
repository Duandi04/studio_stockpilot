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
import { Badge } from "@/components/ui/badge";
import { products, stockMovements } from "@/lib/data";
import { Product } from "@/lib/types";

// Define a simple threshold for classification
const FAST_MOVING_THRESHOLD = 5; // More than 5 "out" movements

type ProductWithMovement = Product & {
  movementCount: number;
  status: "Fast-Moving" | "Slow-Moving";
};

export function AnalysisClient() {
  const analyzedProducts = useMemo(() => {
    return products.map((product) => {
      const movementCount = stockMovements.filter(
        (m) => m.productId === product.id && m.type === "out"
      ).length;

      const status =
        movementCount >= FAST_MOVING_THRESHOLD
          ? "Fast-Moving"
          : "Slow-Moving";

      return {
        ...product,
        movementCount,
        status,
      };
    });
  }, []);

  const fastMoving = analyzedProducts.filter(p => p.status === 'Fast-Moving');
  const slowMoving = analyzedProducts.filter(p => p.status === 'Slow-Moving');

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Fast-Moving Stock</CardTitle>
          <CardDescription>
            Products with high turnover rates.
          </CardDescription>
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
        return <p className="text-sm text-muted-foreground">No products in this category.</p>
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
                  src={product.image}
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
