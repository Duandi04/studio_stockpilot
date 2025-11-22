
'use client';

import React, { useState, useContext, useMemo, useEffect } from 'react';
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
  Filter,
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
  DropdownMenuCheckboxItem,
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
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Input } from '@/components/ui/input';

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
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [globalFilter, setGlobalFilter] = useState('');

  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set());
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const firestore = useFirestore();
  const { toast } = useToast();
  const { currentUser } = useContext(UserContext);
  const isCurrentUserAdmin = currentUser?.role === 'Admin';
  
  const productCategories = useMemo(() => {
    const categories = new Set(products.map(p => p.category));
    return Array.from(categories);
  }, [products]);

  const toggleProduct = (productId: string) => {
    const newSet = new Set(expandedProducts);
    if (newSet.has(productId)) {
      newSet.delete(productId);
    } else {
      newSet.add(productId);
    }
    setExpandedProducts(newSet);
  };

  const columns: ColumnDef<Product>[] = useMemo(() => [
    {
      id: 'expander',
      header: () => null,
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => toggleProduct(row.original.id)}
        >
          {row.getIsExpanded() ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </Button>
      ),
    },
    {
      accessorKey: 'imageUrl',
      header: () => <span className="sr-only">Image</span>,
      cell: ({ row }) => (
        <Image
          alt={row.original.name}
          className="aspect-square rounded-md object-cover"
          height="64"
          src={row.original.imageUrl}
          width="64"
          data-ai-hint={row.original.imageHint}
        />
      ),
    },
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Name
        </Button>
      ),
      cell: ({ row }) => <div className="font-medium">{row.original.name}</div>,
    },
    {
      accessorKey: 'sku',
      header: 'SKU',
    },
    {
      accessorKey: 'category',
      header: 'Category',
      cell: ({ row }) => <Badge variant="outline">{row.original.category}</Badge>,
      filterFn: (row, id, value) => {
        return value.includes(row.getValue(id));
      },
    },
    {
      accessorKey: 'stockLevel',
      header: ({ column }) => (
        <div className="text-right">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Total Stock
          </Button>
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex flex-col items-end">
          <span className="font-bold">{row.original.stockLevel} {row.original.unit}</span>
          {row.original.stockLevel < row.original.safetyStock && (
            <Badge variant="destructive">Low Stock</Badge>
          )}
        </div>
      ),
    },
    {
      id: 'actions',
      cell: ({ row }) => {
        const product = row.original;
        return (
          <div className="text-right">
            {isCurrentUserAdmin && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button aria-haspopup="true" size="icon" variant="ghost">
                    <MoreHorizontal className="h-4 w-4" />
                    <span className="sr-only">Toggle menu</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                  <ProductDetailsDialog product={product}>
                    <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                      <EyeIcon className="mr-2 h-4 w-4" />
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
          </div>
        );
      },
    },
  ], [isCurrentUserAdmin, toggleProduct]);

  const table = useReactTable({
    data: products,
    columns,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      globalFilter,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getRowId: (row) => row.id,
  });
  
  useEffect(() => {
    table.setExpanded(
        expandedProducts.size > 0
        ? Object.fromEntries(Array.from(expandedProducts).map(id => [id, true]))
        : {}
    );
  }, [expandedProducts, table]);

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
          <div className="flex items-center justify-between py-4">
            <Input
              placeholder="Search by name or SKU..."
              value={globalFilter ?? ''}
              onChange={(event) => setGlobalFilter(event.target.value)}
              className="max-w-sm"
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="ml-auto">
                  <Filter className="mr-2 h-4 w-4" />
                  Category
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Filter by Category</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem
                  checked={!table.getColumn('category')?.getFilterValue()}
                  onCheckedChange={() => table.getColumn('category')?.setFilterValue(undefined)}
                >
                  All
                </DropdownMenuCheckboxItem>
                {productCategories.map((category) => (
                  <DropdownMenuCheckboxItem
                    key={category}
                    checked={(table.getColumn('category')?.getFilterValue() as string[])?.includes(category)}
                    onCheckedChange={(checked) => {
                      const currentFilter = (table.getColumn('category')?.getFilterValue() as string[]) || [];
                      if (checked) {
                        table.getColumn('category')?.setFilterValue([...currentFilter, category]);
                      } else {
                        table.getColumn('category')?.setFilterValue(currentFilter.filter(c => c !== category));
                      }
                    }}
                  >
                    {category}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <React.Fragment key={row.id}>
                      <TableRow data-state={row.getIsSelected() && 'selected'}>
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id}>
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </TableCell>
                        ))}
                      </TableRow>
                      {expandedProducts.has(row.original.id) && <BatchDetailsRow product={row.original} />}
                    </React.Fragment>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="h-24 text-center">
                      No results.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className="flex items-center justify-end space-x-2 py-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Next
            </Button>
          </div>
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
                productionDate: (movement as any).productionDate?.toDate(),
                expiryDate: (movement as any).expiryDate?.toDate(),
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
                  <TableHead>Received</TableHead>
                  <TableHead>Production</TableHead>
                  <TableHead>Expiry</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {batchSummaries.map((batch) => {
                  if (!batch.expiryDate) return null;

                  const daysToExpiry = differenceInDays(
                    batch.expiryDate,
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
                        {batch.productionDate ? format(batch.productionDate, 'PP') : 'N/A'}
                      </TableCell>
                      <TableCell>
                        {format(batch.expiryDate, 'PP')}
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

    