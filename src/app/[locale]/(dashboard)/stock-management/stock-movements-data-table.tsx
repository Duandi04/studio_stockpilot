
'use client';

import * as React from 'react';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  ChevronDown,
  Download,
  Eye as EyeIcon,
  Printer,
  Loader2,
  AlertCircle,
  Clock,
  MoreHorizontal,
  Pencil,
  Trash2,
} from 'lucide-react';
import type { StockMovement, Product, User } from '@/lib/types';
import { format, differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import QRCode from 'qrcode.react';
import { useTranslations } from 'next-intl';
import { UserContext } from '@/context/user-context';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { deleteDoc, doc } from 'firebase/firestore';
import { StockMovementForm } from './stock-movement-form';

// StockMovementDetailsDialog component
function StockMovementDetailsDialog({
  movement,
  products,
  children,
}: {
  movement: StockMovement | null;
  products: Product[];
  children: React.ReactNode;
}) {
  const t = useTranslations("StockManagementPage.details_dialog");
  const [open, setOpen] = React.useState(false);
  const [isPrinting, setIsPrinting] = React.useState(false);

  if (!movement) return null;

  const product = products.find((p) => p.id === movement.productId);
  const movementDate = (movement.date as any)?.toDate
    ? (movement.date as any).toDate()
    : new Date();
    
  const productionDate = (movement.productionDate as any)?.toDate?.();
  const expiryDate = (movement.expiryDate as any)?.toDate?.();

  const handlePrintQr = () => {
    setIsPrinting(true);
    const canvas = document.querySelector('#qr-code-to-print canvas') as HTMLCanvasElement;
    if (!canvas) {
        setIsPrinting(false);
        return;
    }
    
    const qrImageSrc = canvas.toDataURL('image/png');
    const printWindow = window.open('', '', 'height=400,width=400');
    
    if (printWindow) {
        printWindow.document.write('<html><head><title>Print QR Code</title>');
        printWindow.document.write('<style>body { text-align: center; font-family: sans-serif; }</style>');
        printWindow.document.write('</head><body>');
        printWindow.document.write(`<h3>${product?.name || 'Transaction'}</h3>`);
        printWindow.document.write(`<p>Batch ID: ${movement.batchId.substring(0, 8)}...</p>`);
        printWindow.document.write(`<img id="qrPrintImage" src="${qrImageSrc}" style="width: 200px; height: 200px;" />`);
        printWindow.document.write('</body></html>');
        printWindow.document.close();

        const qrImage = printWindow.document.getElementById('qrPrintImage') as HTMLImageElement;

        const checkImageReady = setInterval(() => {
            if (qrImage.complete && qrImage.naturalHeight !== 0) {
                clearInterval(checkImageReady);
                printWindow.focus();
                printWindow.print();
                printWindow.close();
                setIsPrinting(false);
            }
        }, 100);

        setTimeout(() => {
            clearInterval(checkImageReady);
            if(isPrinting) {
              setIsPrinting(false);
            }
        }, 5000);

    } else {
        setIsPrinting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>
            {t('description', { id: movement.id.substring(0, 8)})}
          </DialogDescription>
        </DialogHeader>
        <div className="text-sm bg-muted p-4 rounded-md space-y-2">
          <p>
            <strong>{t('product')}:</strong> {product?.name || t('unknown')}
          </p>
          <p>
            <strong>{t('type')}:</strong>
            <span
              className={cn(
                'font-semibold ml-2',
                movement.type === 'incoming'
                  ? 'text-accent'
                  : 'text-destructive'
              )}
            >
              {movement.type.toUpperCase()}
            </span>
          </p>
          <p>
            <strong>{t('quantity')}:</strong> {movement.quantity} {product?.unit}
          </p>
          <p>
            <strong>{t('batch_id')}:</strong>{' '}
            <span className="font-mono text-xs">{movement.batchId}</span>
          </p>
          <p>
            <strong>{t('transaction_date')}:</strong> {movement.date ? format(movementDate, 'PPpp') : t('pending')}
          </p>
           <p>
            <strong>{t('production_date')}:</strong>{' '}
            {productionDate ? format(productionDate, 'PP') : 'N/A'}
          </p>
          <p>
            <strong>{t('expiry_date')}:</strong>{' '}
            {expiryDate ? format(expiryDate, 'PP') : 'N/A'}
          </p>
        </div>
        <div className="flex justify-center items-center flex-col gap-2 pt-4">
          <p className="text-sm font-medium">{t('qr_code_label')}</p>
          <div id="qr-code-to-print" className="p-2 bg-white rounded-md inline-block">
            <QRCode value={movement.batchId} size={128} renderAs="canvas" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t('close_button')}
          </Button>
          {movement.type === 'incoming' && (
            <Button onClick={handlePrintQr} disabled={isPrinting}>
              {isPrinting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                  <Printer className="mr-2 h-4 w-4" />
              )}
              {isPrinting ? t('printing_button') : t('print_button')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Main DataTable component
export function StockMovementsDataTable({
  movements,
  products,
}: {
  movements: StockMovement[];
  products: Product[];
}) {
  const t = useTranslations("StockManagementPage.history_table");
  const { currentUser } = React.useContext(UserContext);
  const firestore = useFirestore();
  const { toast } = useToast();

  const isCurrentUserAdmin = currentUser?.role === 'Admin';
  
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});
  const [movementToDelete, setMovementToDelete] = React.useState<MovementData | null>(null);

  const data = React.useMemo(() => {
    const batchUsage = new Set<string>();
    movements.forEach(m => {
        if (m.type === 'outgoing') {
            batchUsage.add(m.batchId);
        }
    });

    return movements.map((m) => {
      const isLocked = m.type === 'incoming' && batchUsage.has(m.batchId);
      return {
        ...m,
        productName: products.find((p) => p.id === m.productId)?.name || 'Unknown',
        sku: products.find((p) => p.id === m.productId)?.sku || 'N/A',
        unit: products.find((p) => p.id === m.productId)?.unit || '',
        isLocked,
      };
    });
  }, [movements, products]);

  type MovementData = (typeof data)[0];

  const handleDeleteMovement = async () => {
    if (!movementToDelete || !firestore) return;
    try {
      await deleteDoc(doc(firestore, 'stock_movements', movementToDelete.id));
      toast({
        title: t('toast_delete_success_title'),
        description: t('toast_delete_success_desc'),
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('toast_delete_error_title'),
        description: error.message,
      });
    } finally {
      setMovementToDelete(null);
    }
  };

  const columns: ColumnDef<MovementData>[] = React.useMemo(
    () => [
      {
        accessorKey: 'productName',
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            {t('header_product')}
          </Button>
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-medium">{row.getValue('productName')}</div>
            <div className="text-sm text-muted-foreground">{row.original.sku}</div>
          </div>
        ),
      },
      {
        accessorKey: 'type',
        header: t('header_type'),
        cell: ({ row }) => (
          <Badge
            variant={
              row.getValue('type') === 'incoming' ? 'secondary' : 'destructive'
            }
          >
            {row.getValue('type')}
          </Badge>
        ),
        filterFn: (row, id, value) => {
            return value.includes(row.getValue(id))
        },
      },
      {
        accessorKey: 'quantity',
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="text-right w-full justify-end"
          >
            {t('header_quantity')}
          </Button>
        ),
        cell: ({ row }) => (
          <div className="text-right">
            {row.getValue('quantity')} {row.original.unit}
          </div>
        ),
      },
      {
        accessorKey: 'productionDate',
        header: t('header_production'),
        cell: ({ row }) => {
            const date = (row.original.productionDate as any)?.toDate();
            return date ? format(date, 'PP') : 'N/A';
        }
      },
      {
        accessorKey: 'expiryDate',
        header: t('header_expiry'),
        cell: ({ row }) => {
            const expiryDate = (row.original.expiryDate as any)?.toDate();
            if (!expiryDate) return 'N/A';

            const daysToExpiry = differenceInDays(expiryDate, new Date());
            let expiryStatus: 'good' | 'soon' | 'near' | 'expired' = 'good';
            if (daysToExpiry <= 0) expiryStatus = 'expired';
            else if (daysToExpiry <= 30) expiryStatus = 'soon';
            else if (daysToExpiry <= 90) expiryStatus = 'near';

            return (
                <div className="flex flex-col items-start">
                    <span>{format(expiryDate, 'PP')}</span>
                    {expiryStatus === 'expired' && (
                      <Badge variant="destructive" className="mt-1">{t('status_expired')}</Badge>
                    )}
                    {expiryStatus === 'soon' && (
                      <Badge
                        variant="destructive"
                        className="bg-orange-500 text-white mt-1"
                      >
                        <AlertCircle className="mr-1 h-3 w-3" />
                        {t('status_expires_in', { days: daysToExpiry })}
                      </Badge>
                    )}
                    {expiryStatus === 'near' && (
                      <Badge
                        variant="secondary"
                        className="bg-yellow-400 text-black mt-1"
                      >
                        <Clock className="mr-1 h-3 w-3" />
                        {t('status_expires_in', { days: daysToExpiry })}
                      </Badge>
                    )}
                </div>
            )
        }
      },
      {
        accessorKey: 'date',
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="text-right w-full justify-end"
          >
            {t('header_recorded')}
          </Button>
        ),
        cell: ({ row }) => {
          const date = (row.getValue('date') as any)?.toDate();
          return (
            <div className="text-right">
              {date ? format(date, 'PP') : t('pending')}
            </div>
          );
        },
      },
      {
        id: 'actions',
        cell: ({ row }) => {
          const movement = row.original;
          const isActionDisabled = movement.isLocked || movement.type === 'outgoing';
          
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
                      <StockMovementDetailsDialog movement={movement} products={products}>
                        <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                          <EyeIcon className="mr-2 h-4 w-4" />
                          {t('action_view')}
                        </DropdownMenuItem>
                      </StockMovementDetailsDialog>
                      {isCurrentUserAdmin && (
                        <>
                          <DropdownMenuSeparator />
                           <Tooltip>
                            <TooltipTrigger asChild>
                                <div>
                                <StockMovementForm mode="edit" movement={movement}>
                                    <DropdownMenuItem onSelect={(e) => e.preventDefault()} disabled={isActionDisabled} className="w-full">
                                        <Pencil className="mr-2 h-4 w-4" />
                                        {t('action_edit')}
                                    </DropdownMenuItem>
                                </StockMovementForm>
                                </div>
                            </TooltipTrigger>
                            {isActionDisabled && (
                                <TooltipContent>
                                    <p>{t('tooltip_locked')}</p>
                                </TooltipContent>
                            )}
                          </Tooltip>

                          <Tooltip>
                            <TooltipTrigger asChild>
                                <div>
                                <DropdownMenuItem
                                    className="text-destructive"
                                    onClick={() => setMovementToDelete(movement)}
                                    disabled={isActionDisabled}
                                >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    {t('action_delete')}
                                </DropdownMenuItem>
                                </div>
                            </TooltipTrigger>
                             {isActionDisabled && (
                                <TooltipContent>
                                    <p>{t('tooltip_locked')}</p>
                                </TooltipContent>
                            )}
                          </Tooltip>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
              </TooltipProvider>
            </div>
          );
        },
      },
    ],
    [products, t, isCurrentUserAdmin]
  );

  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  });

  const handleExport = () => {
    const headers = ['ID', 'Product Name', 'SKU', 'Type', 'Quantity', 'Unit', 'User', 'Date', 'Batch ID'];
    const rows = table.getFilteredRowModel().rows.map(row => {
        const movement = row.original;
        const date = (movement.date as any)?.toDate?.().toISOString() || new Date().toISOString();
        return [movement.id, movement.productName, movement.sku, movement.type, movement.quantity, movement.unit, movement.userId, date, movement.batchId]
            .map(val => `"${String(val ?? '').replace(/"/g, '""')}"`).join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-t,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `stock_movements_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };


  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="w-full">
          <div className="flex items-center justify-between py-4">
            <Input
              placeholder={t('search_placeholder')}
              value={
                (table.getColumn('productName')?.getFilterValue() as string) ?? ''
              }
              onChange={(event) =>
                table.getColumn('productName')?.setFilterValue(event.target.value)
              }
              className="max-w-sm"
            />
             <div className="flex items-center gap-2">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline">
                        {t('filter_type_button')} <ChevronDown className="ml-2 h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuCheckboxItem
                            checked={table.getColumn('type')?.getFilterValue() === undefined}
                            onCheckedChange={() => table.getColumn('type')?.setFilterValue(undefined)}
                        >
                            {t('filter_all')}
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                             checked={(table.getColumn('type')?.getFilterValue() as string[])?.includes('incoming')}
                             onCheckedChange={(checked) => {
                                 const currentFilter = (table.getColumn('type')?.getFilterValue() as string[] || []);
                                 if (checked) {
                                    table.getColumn('type')?.setFilterValue([...currentFilter, 'incoming']);
                                 } else {
                                    table.getColumn('type')?.setFilterValue(currentFilter.filter(t => t !== 'incoming'));
                                 }
                             }}
                        >
                            {t('filter_incoming')}
                        </DropdownMenuCheckboxItem>
                         <DropdownMenuCheckboxItem
                             checked={(table.getColumn('type')?.getFilterValue() as string[])?.includes('outgoing')}
                             onCheckedChange={(checked) => {
                                 const currentFilter = (table.getColumn('type')?.getFilterValue() as string[] || []);
                                 if (checked) {
                                    table.getColumn('type')?.setFilterValue([...currentFilter, 'outgoing']);
                                 } else {
                                    table.getColumn('type')?.setFilterValue(currentFilter.filter(t => t !== 'outgoing'));
                                 }
                             }}
                        >
                            {t('filter_outgoing')}
                        </DropdownMenuCheckboxItem>
                    </DropdownMenuContent>
                </DropdownMenu>
                <Button variant="outline" size="sm" onClick={handleExport}>
                    <Download className="mr-2 h-4 w-4" />
                    {t('export_button')}
                </Button>
            </div>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => {
                      return (
                        <TableHead key={header.id}>
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                        </TableHead>
                      );
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && 'selected'}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="h-24 text-center"
                    >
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
        </div>
         <AlertDialog
            open={!!movementToDelete}
            onOpenChange={(open) => !open && setMovementToDelete(null)}
        >
            <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>{t('delete_dialog_title')}</AlertDialogTitle>
                <AlertDialogDescription>
                 {t('delete_dialog_desc')}
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>{t('cancel_button')}</AlertDialogCancel>
                <AlertDialogAction
                onClick={handleDeleteMovement}
                className="bg-destructive hover:bg-destructive/90"
                >
                {t('confirm_delete_button')}
                </AlertDialogAction>
            </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
