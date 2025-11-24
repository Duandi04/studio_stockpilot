
'use client';

import React, { useState, useContext, useMemo } from 'react';
import {
  MoreHorizontal,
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { Product, StockMovement } from '@/lib/types';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, deleteDoc } from 'firebase/firestore';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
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
import { useTranslations } from 'next-intl';

type ProductWithStock = Product & { stockLevel: number; hasMovements: boolean };

interface ProductsClientProps {
  products: Product[];
}

function ProductDetailsDialog({ product, children }: { product: ProductWithStock | null; children: React.ReactNode }) {
    const t = useTranslations("ProductsPage.details_dialog");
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
                <div className="grid grid-cols-1 gap-y-4 text-sm pt-4">
                   {product.description && (
                       <div className="bg-muted/50 p-3 rounded-md">
                           <h4 className="font-semibold mb-2">{t('description')}</h4>
                            <p className="text-muted-foreground whitespace-pre-wrap">{product.description}</p>
                       </div>
                   )}
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                        <div className="font-semibold text-muted-foreground">{t('category')}</div>
                        <div><Badge variant="outline">{product.category}</Badge></div>
                        
                        <div className="font-semibold text-muted-foreground">{t('current_stock')}</div>
                        <div>{product.stockLevel} {product.unit}</div>

                        <div className="font-semibold text-muted-foreground">{t('safety_stock')}</div>
                        <div>{product.safetyStock} {product.unit}</div>
                        
                        <div className="font-semibold text-muted-foreground">{t('fast_moving_threshold')}</div>
                        <div>{product.fastMovingThreshold} {product.unit}/90d</div>

                        <div className="font-semibold text-muted-foreground">{t('status')}</div>
                        <div>
                            {product.stockLevel < product.safetyStock ? (
                                <Badge variant="destructive">{t('status_low')}</Badge>
                            ) : (
                                <Badge variant="secondary">{t('status_in_stock')}</Badge>
                            )}
                        </div>
                        <div className="font-semibold text-muted-foreground">{t('created_at')}</div>
                        <div>{createdAt ? format(createdAt, 'PPpp') : 'N/A'}</div>

                        <div className="font-semibold text-muted-foreground">{t('last_updated')}</div>
                        <div>{updatedAt ? format(updatedAt, 'PPpp') : 'N/A'}</div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setOpen(false)}>{t('close_button')}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export function ProductsClient({ products }: ProductsClientProps) {
  const t = useTranslations("ProductsPage.list");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [globalFilter, setGlobalFilter] = useState('');

  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const firestore = useFirestore();
  const { toast } = useToast();
  const { currentUser } = useContext(UserContext);
  const isCurrentUserAdmin = currentUser?.role === 'Admin' || currentUser?.role === 'Owner';

  const stockMovementsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'stock_movements') : null),
    [firestore]
  );
  const { data: stockMovements } = useCollection<StockMovement>(stockMovementsQuery);

  const productsWithStock = useMemo<ProductWithStock[]>(() => {
    if (!products) {
        return [];
    }
    if (!stockMovements) {
        return products.map(p => ({ ...p, stockLevel: 0, hasMovements: false, description: p.description || '' }));
    }

    const stockLevels = new Map<string, number>();
    const movementCounts = new Map<string, number>();

    stockMovements.forEach(m => {
        const currentStock = stockLevels.get(m.productId) || 0;
        const currentCount = movementCounts.get(m.productId) || 0;

        if (m.type === 'incoming') {
            stockLevels.set(m.productId, currentStock + m.quantity);
        } else {
            stockLevels.set(m.productId, currentStock - m.quantity);
        }
        movementCounts.set(m.productId, currentCount + 1);
    });

    return products.map(p => ({
        ...p,
        stockLevel: stockLevels.get(p.id) || 0,
        hasMovements: (movementCounts.get(p.id) || 0) > 0,
    }));
  }, [products, stockMovements]);
  
  const productCategories = useMemo(() => {
    const categories = new Set(products.map(p => p.category));
    return Array.from(categories);
  }, [products]);

  const columns: ColumnDef<ProductWithStock>[] = useMemo(() => [
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          {t('header_name')}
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
      header: t('header_category'),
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
            {t('header_stock')}
          </Button>
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex flex-col items-end">
          <span className="font-bold">{row.original.stockLevel} {row.original.unit}</span>
          {row.original.stockLevel < row.original.safetyStock && (
            <Badge variant="destructive">{t('low_stock_badge')}</Badge>
          )}
        </div>
      ),
    },
    {
      id: 'actions',
      cell: ({ row }) => {
        const product = row.original;
        
        const deleteMenuItem = (
             <DropdownMenuItem
                className="text-destructive"
                disabled={product.hasMovements}
                onClick={() => {
                    if (!product.hasMovements) {
                        setProductToDelete(product);
                    }
                }}
            >
                <Trash2 className="mr-2 h-4 w-4" />
                {t('action_delete')}
            </DropdownMenuItem>
        );

        return (
          <div className="text-right">
             <TooltipProvider>
                <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button aria-haspopup="true" size="icon" variant="ghost">
                    <MoreHorizontal className="h-4 w-4" />
                    <span className="sr-only">{t('toggle_menu')}</span>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuLabel>{t('actions_label')}</DropdownMenuLabel>
                    <ProductDetailsDialog product={product}>
                    <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                        <EyeIcon className="mr-2 h-4 w-4" />
                        {t('action_view')}
                    </DropdownMenuItem>
                    </ProductDetailsDialog>
                    {isCurrentUserAdmin && (
                    <>
                        <DropdownMenuSeparator />
                        <ProductForm mode="edit" product={product}>
                        <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                            <Pencil className="mr-2 h-4 w-4" />
                            {t('action_edit')}
                        </DropdownMenuItem>
                        </ProductForm>
                        
                        {product.hasMovements ? (
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    {/* The disabled item is wrapped for the tooltip to work */}
                                    <div className="relative flex cursor-not-allowed items-center rounded-sm px-2 py-1.5 text-sm text-destructive opacity-50 outline-none">
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        {t('action_delete')}
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>Cannot delete product with stock movements.</p>
                                </TooltipContent>
                            </Tooltip>
                        ) : (
                            <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => setProductToDelete(product)}
                                >
                                <Trash2 className="mr-2 h-4 w-4" />
                                {t('action_delete')}
                            </DropdownMenuItem>
                        )}
                    </>
                    )}
                </DropdownMenuContent>
                </DropdownMenu>
            </TooltipProvider>
          </div>
        );
      },
    },
  ], [isCurrentUserAdmin, t]);

  const table = useReactTable({
    data: productsWithStock,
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
  
  const handleDeleteProduct = async () => {
    if (!productToDelete || !firestore) return;
    try {
      await deleteDoc(doc(firestore, 'products', productToDelete.id));
      toast({
        title: t('toast_delete_success_title'),
        description: t('toast_delete_success_desc', { name: productToDelete.name }),
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('toast_delete_error_title'),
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
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>
            {t('description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between py-4">
            <Input
              placeholder={t('search_placeholder')}
              value={globalFilter ?? ''}
              onChange={(event) => setGlobalFilter(event.target.value)}
              className="max-w-sm"
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="ml-auto">
                  <Filter className="mr-2 h-4 w-4" />
                  {t('filter_category_button')}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{t('filter_label')}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem
                  checked={!table.getColumn('category')?.getFilterValue()}
                  onCheckedChange={() => table.getColumn('category')?.setFilterValue(undefined)}
                >
                  {t('filter_all')}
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
                    </React.Fragment>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="h-24 text-center">
                      {t('no_results')}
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
              {t('prev_button')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              {t('next_button')}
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
            <AlertDialogTitle>{t('delete_dialog_title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('delete_dialog_desc', { name: productToDelete?.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('delete_dialog_cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteProduct}
              className="bg-destructive hover:bg-destructive/90"
            >
              {t('delete_dialog_confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
