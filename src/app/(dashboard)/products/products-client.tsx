
'use client';

import React, { useState, useContext, useMemo } from 'react';
import Image from 'next/image';
import {
  MoreHorizontal,
  ChevronDown,
  ChevronRight,
  AlertCircle,
  Clock,
  Trash2,
  Pencil,
  Eye as EyeIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { Product, StockMovement, BatchSummary } from '@/lib/types';
import {
  useFirestore,
  useCollection,
  useMemoFirebase,
} from '@/firebase';
import { doc, deleteDoc, collection, query, where, orderBy } from 'firebase/firestore';
import { format, differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { UserContext } from '@/context/user-context';
import { ProductForm } from './product-form';

interface ProductsClientProps {
  products: Product[];
}

function ProductDetailsDialog({ product, children }: { product: Product | null; children: React.ReactNode }) {
    const [open, setOpen] = useState(false);
    if (!product) return null;

    const createdAt = (product as any).createdAt?.toDate();
    const updatedAt = (product as any).updatedAt?.toDate();

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{product.name}</DialogTitle>
                    <DialogDescription>SKU: {product.sku}</DialogDescription>
                </DialogHeader>
                <div className="flex justify-center">
                    <Image
                        alt={product.name}
                        className="aspect-square rounded-md object-cover"
                        height="128"
                        src={product.imageUrl}
                        width="128"
                        data-ai-hint={product.imageHint}
                    />
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <div className="font-semibold text-muted-foreground">Category</div>
                    <div><Badge variant="outline">{product.category}</Badge></div>
                    
                    <div className="font-semibold text-muted-foreground">Current Stock</div>
                    <div>{product.stockLevel} {product.unit}</div>

                    <div className="font-semibold text-muted-foreground">Safety Stock</div>
                    <div>{product.safetyStock} {product.unit}</div>

                    <div className="font-semibold text-muted-foreground">Status</div>
                    <div>
                        {product.stockLevel < product.safetyStock ? (
                            <Badge variant="destructive">Low Stock</Badge>
                        ) : (
                            <Badge variant="secondary">In Stock</Badge>
                        )}
                    </div>
                     <div className="font-semibold text-muted-foreground">Created At</div>
                    <div>{createdAt ? format(createdAt, 'PPpp') : 'N/A'}</div>

                    <div className="font-semibold text-muted-foreground">Last Updated</div>
                    <div>{updatedAt ? format(updatedAt, 'PPpp') : 'N/A'}</div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setOpen(false)}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export function ProductsClient({ products }: ProductsClientProps) {
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(
    new Set()
  );
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const firestore = useFirestore();
  const { toast } = useToast();
  const { currentUser } = useContext(UserContext);
  const isCurrentUserAdmin = currentUser?.role === 'Admin';


  const toggleProduct = (productId: string) => {
    const newSet = new Set(expandedProducts);
    if (newSet.has(productId)) {
      newSet.delete(productId);
    } else {
      newSet.add(productId);
    }
    setExpandedProducts(newSet);
  };

  const handleDeleteProduct = async () => {
    if (!productToDelete || !firestore) return;

    try {
      await deleteDoc(doc(firestore, 'products', productToDelete.id));
      
      toast({
        title: 'Product Deleted',
        description: `"${productToDelete.name}" has been removed.`,
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error deleting product',
        description: error.message,
      });
    } finally {
      setProductToDelete(null);
    }
  };

  return (
    <>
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

                return (
                  <React.Fragment key={product.id}>
                    <TableRow
                      data-state={isExpanded ? 'open' : 'closed'}
                    >
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => toggleProduct(product.id)}
                        >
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
                          src={product.imageUrl}
                          width="64"
                          data-ai-hint={product.imageHint}
                        />
                      </TableCell>
                      <TableCell className="font-medium">
                        {product.name}
                      </TableCell>
                      <TableCell>{product.sku}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{product.category}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-col items-end">
                          <span className="font-bold">{product.stockLevel}</span>
                          {product.stockLevel < product.safetyStock && (
                            <Badge variant="destructive">Low Stock</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                         {isCurrentUserAdmin && (
                            <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                aria-haspopup="true"
                                size="icon"
                                variant="ghost"
                                >
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Toggle menu</span>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <ProductDetailsDialog product={product}>
                                    <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                        <EyeIcon className="mr-2 h-4 w-4"/>
                                        View Details
                                    </DropdownMenuItem>
                                </ProductDetailsDialog>
                                <DropdownMenuSeparator />
                                <ProductForm mode="edit" product={product}>
                                     <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                        <Pencil className="mr-2 h-4 w-4" />
                                        Edit Product
                                    </DropdownMenuItem>
                                </ProductForm>
                                <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => setProductToDelete(product)}
                                >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Product
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                            </DropdownMenu>
                         )}
                      </TableCell>
                    </TableRow>
                    {isExpanded && <BatchDetailsRow product={product} />}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <AlertDialog
        open={!!productToDelete}
        onOpenChange={(open) => !open && setProductToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              product "{productToDelete?.name}" and all its associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteProduct}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function BatchDetailsRow({ product }: { product: Product }) {
  const firestore = useFirestore();

  const movementsQuery = useMemoFirebase(
    () =>
      firestore
        ? query(
            collection(firestore, `stock_movements`),
            where('productId', '==', product.id),
            orderBy('date', 'desc')
          )
        : null,
    [firestore, product.id]
  );
  const { data: movements, isLoading } = useCollection<StockMovement>(movementsQuery);
  
  const batchSummaries: BatchSummary[] = useMemo(() => {
    if (!movements) return [];
    
    const batches = new Map<string, BatchSummary>();

    const sortedMovements = [...movements].sort((a,b) => (a.date as any).toDate() - (b.date as any).toDate());

    for (const movement of sortedMovements) {
        if (movement.type === 'incoming') {
            batches.set(movement.batchId, {
                id: movement.batchId,
                productId: movement.productId,
                initialQuantity: movement.quantity,
                remainingQuantity: movement.quantity,
                receivedDate: (movement.date as any).toDate(),
            });
        } else if (movement.type === 'outgoing') {
            // Find ALL batches for this product and try to decrement from the oldest one first
            const productBatches = Array.from(batches.values())
                .filter(b => b.productId === movement.productId)
                .sort((a, b) => a.receivedDate.getTime() - b.receivedDate.getTime());
            
            let quantityToDecrement = movement.quantity;

            for (const batch of productBatches) {
                if (quantityToDecrement === 0) break;
                
                const batchToUpdate = batches.get(batch.id);
                if (batchToUpdate && batchToUpdate.remainingQuantity > 0) {
                    const amountToTake = Math.min(quantityToDecrement, batchToUpdate.remainingQuantity);
                    batchToUpdate.remainingQuantity -= amountToTake;
                    quantityToDecrement -= amountToTake;
                }
            }
        }
    }
    return Array.from(batches.values()).sort((a,b) => b.receivedDate.getTime() - a.receivedDate.getTime());

  }, [movements]);


  const getExpiryDate = (receivedDate: any) => {
    const date = receivedDate?.toDate ? receivedDate.toDate() : new Date(receivedDate);
    return new Date(date.setFullYear(date.getFullYear() + 2));
  };

  return (
    <TableRow className="bg-muted/50 hover:bg-muted/50">
      <TableCell colSpan={7} className="p-0">
        <div className="p-4">
          <h4 className="text-sm font-semibold mb-2 ml-2">
            Batches for {product.name}
          </h4>
          {isLoading && (
            <div className="space-y-2 p-4">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          )}
          {!isLoading && (!batchSummaries || batchSummaries.length === 0) ? (
             <p className="text-sm text-muted-foreground p-4 text-center">
              No batches found for this product.
            </p>
          ) : null}
          {!isLoading && batchSummaries && batchSummaries.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Batch ID</TableHead>
                  <TableHead>Remaining Qty</TableHead>
                  <TableHead>Received Date</TableHead>
                  <TableHead>Est. Expiry Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {batchSummaries.map((batch) => {
                  const expiryDate = getExpiryDate(batch.receivedDate);
                  const daysToExpiry = differenceInDays(
                    expiryDate,
                    new Date()
                  );
                  let expiryStatus: 'good' | 'soon' | 'near' | 'expired' =
                    'good';
                  if (daysToExpiry <= 0) expiryStatus = 'expired';
                  else if (daysToExpiry <= 30) expiryStatus = 'soon';
                  else if (daysToExpiry <= 90) expiryStatus = 'near';

                  return (
                    <TableRow key={batch.id}>
                      <TableCell className="font-mono text-xs">
                        {batch.id.substring(0, 8)}...
                      </TableCell>
                      <TableCell>
                        {batch.remainingQuantity} / {batch.initialQuantity} {product.unit}
                      </TableCell>
                      <TableCell>
                        {format(batch.receivedDate, 'PP')}
                      </TableCell>
                      <TableCell>
                        {format(expiryDate, 'PP')}
                      </TableCell>
                      <TableCell>
                        {expiryStatus === 'expired' && (
                          <Badge variant="destructive">Expired</Badge>
                        )}
                        {expiryStatus === 'soon' && (
                          <Badge
                            variant="destructive"
                            className="bg-orange-500 text-white"
                          >
                            <AlertCircle className="mr-1 h-3 w-3" />
                            Expires in {daysToExpiry} days
                          </Badge>
                        )}
                        {expiryStatus === 'near' && (
                          <Badge
                            variant="secondary"
                            className="bg-yellow-400 text-black"
                          >
                            <Clock className="mr-1 h-3 w-3" />
                            Expires in {daysToExpiry} days
                          </Badge>
                        )}
                        {expiryStatus === 'good' && (
                          <Badge variant="outline">Good</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : null}
        </div>
      </TableCell>
    </TableRow>
  );
}
