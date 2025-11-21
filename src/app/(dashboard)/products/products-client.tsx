"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  MoreHorizontal,
  ChevronDown,
  ChevronRight,
  AlertCircle,
  Clock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Product, ProductBatch } from "@/lib/types";
import { format, differenceInDays } from "date-fns";
import { cn } from "@/lib/utils";

interface ProductsClientProps {
  products: Product[];
  batches: ProductBatch[];
}

export function ProductsClient({ products, batches }: ProductsClientProps) {
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(
    new Set()
  );

  const toggleProduct = (productId: string) => {
    const newSet = new Set(expandedProducts);
    if (newSet.has(productId)) {
      newSet.delete(productId);
    } else {
      newSet.add(productId);
    }
    setExpandedProducts(newSet);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Product List</CardTitle>
        <CardDescription>
          A comprehensive list of all products and their batches.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40px]"></TableHead>
              <TableHead className="hidden w-[100px] sm:table-cell">
                <span className="sr-only">Image</span>
              </TableHead>
              <TableHead>Name</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Total Stock</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((product) => {
              const isExpanded = expandedProducts.has(product.id);
              const productBatches = batches.filter(
                (b) => b.productId === product.id
              );

              return (
                <React.Fragment key={product.id}>
                  <TableRow
                    data-state={isExpanded ? "open" : "closed"}
                    className="cursor-pointer"
                    onClick={() => toggleProduct(product.id)}
                  >
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </Button>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Image
                        alt={product.name}
                        className="aspect-square rounded-md object-cover"
                        height="64"
                        src={product.image}
                        width="64"
                        data-ai-hint={product.imageHint}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.sku}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{product.category}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-col items-end">
                        <span className="font-bold">{product.stock}</span>
                        {product.stock < product.safetyStock && (
                          <Badge variant="destructive">Low Stock</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            aria-haspopup="true"
                            size="icon"
                            variant="ghost"
                            onClick={(e) => e.stopPropagation()} // Prevent row click
                          >
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Toggle menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem>Edit Product</DropdownMenuItem>
                          <DropdownMenuItem>Delete Product</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                  {isExpanded && (
                    <BatchDetailsRow
                      product={product}
                      batches={productBatches}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function BatchDetailsRow({
  product,
  batches,
}: {
  product: Product;
  batches: ProductBatch[];
}) {
  return (
    <TableRow className="bg-muted/50 hover:bg-muted/50">
      <TableCell colSpan={7} className="p-0">
        <div className="p-4">
          <h4 className="text-sm font-semibold mb-2 ml-2">
            Batches for {product.name}
          </h4>
          {batches.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Batch ID</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Production Date</TableHead>
                  <TableHead>Expiry Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>
                    <span className="sr-only">QR</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {batches.map((batch) => {
                  const daysToExpiry = differenceInDays(
                    batch.expiryDate,
                    new Date()
                  );
                  let expiryStatus: "good" | "soon" | "near" | "expired" =
                    "good";
                  if (daysToExpiry <= 0) expiryStatus = "expired";
                  else if (daysToExpiry <= 30) expiryStatus = "soon";
                  else if (daysToExpiry <= 90) expiryStatus = "near";

                  return (
                    <TableRow key={batch.id}>
                      <TableCell className="font-mono text-xs">{batch.id}</TableCell>
                      <TableCell>
                        {batch.quantity} {product.unit}
                      </TableCell>
                      <TableCell>{format(batch.productionDate, "PP")}</TableCell>
                      <TableCell>{format(batch.expiryDate, "PP")}</TableCell>
                      <TableCell>
                        {expiryStatus === "expired" && (
                          <Badge variant="destructive">Expired</Badge>
                        )}
                        {expiryStatus === "soon" && (
                          <Badge
                            variant="destructive"
                            className="bg-orange-500 text-white"
                          >
                            <AlertCircle className="mr-1 h-3 w-3" />
                            Expires in {daysToExpiry} days
                          </Badge>
                        )}
                        {expiryStatus === "near" && (
                          <Badge
                            variant="secondary"
                            className="bg-yellow-400 text-black"
                          >
                            <Clock className="mr-1 h-3 w-3" />
                            Expires in {daysToExpiry} days
                          </Badge>
                        )}
                        {expiryStatus === "good" && (
                           <Badge variant="outline">Good</Badge>
                        )}
                      </TableCell>
                       <TableCell className="text-right">
                         {/* QR code will be here */}
                       </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground p-4 text-center">
              No batches found for this product.
            </p>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}
