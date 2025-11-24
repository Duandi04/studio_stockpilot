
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
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChevronDown,
  Download,
  Eye as EyeIcon,
  Printer,
  Loader2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import type { StockMovement, Product } from '@/lib/types';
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

        // Timeout to prevent infinite loop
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
          <DialogTitle>Transaction Details</DialogTitle>
          <DialogDescription>
            Details for transaction ID: {movement.id.substring(0, 8)}...
          </DialogDescription>
        </DialogHeader>
        <div className="text-sm bg-muted p-4 rounded-md space-y-2">
          <p>
            <strong>Product:</strong> {product?.name || 'Unknown'}
          </p>
          <p>
            <strong>Type:</strong>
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
            <strong>Quantity:</strong> {movement.quantity} {product?.unit}
          </p>
          <p>
            <strong>Batch ID:</strong>{' '}
            <span className="font-mono text-xs">{movement.batchId}</span>
          </p>
          <p>
            <strong>Transaction Date:</strong> {movement.date ? format(movementDate, 'PPpp') : 'Pending...'}
          </p>
           <p>
            <strong>Production Date:</strong>{' '}
            {productionDate ? format(productionDate, 'PP') : 'N/A'}
          </p>
          <p>
            <strong>Expiry Date:</strong>{' '}
            {expiryDate ? format(expiryDate, 'PP') : 'N/A'}
          </p>
        </div>
        <div className="flex justify-center items-center flex-col gap-2 pt-4">
          <p className="text-sm font-medium">Batch QR Code</p>
          <div id="qr-code-to-print" className="p-2 bg-white rounded-md inline-block">
            <QRCode value={movement.batchId} size={128} renderAs="canvas" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Close
          </Button>
          <Button onClick={handlePrintQr} disabled={isPrinting}>
            {isPrinting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
                <Printer className="mr-2 h-4 w-4" />
            )}
            {isPrinting ? 'Printing...' : 'Print QR'}
          </Button>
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
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});

  const data = React.useMemo(() => {
    return movements.map((m) => ({
      ...m,
      productName: products.find((p) => p.id === m.productId)?.name || 'Unknown',
      sku: products.find((p) => p.id === m.productId)?.sku || 'N/A',
      unit: products.find((p) => p.id === m.productId)?.unit || '',
    }));
  }, [movements, products]);

  type MovementData = (typeof data)[0];

  const columns: ColumnDef<MovementData>[] = React.useMemo(
    () => [
      {
        accessorKey: 'productName',
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Product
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
        header: 'Type',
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
            Quantity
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
        header: 'Production',
        cell: ({ row }) => {
            const date = (row.original.productionDate as any)?.toDate();
            return date ? format(date, 'PP') : 'N/A';
        }
      },
      {
        accessorKey: 'expiryDate',
        header: 'Expiry',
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
                      <Badge variant="destructive" className="mt-1">Expired</Badge>
                    )}
                    {expiryStatus === 'soon' && (
                      <Badge
                        variant="destructive"
                        className="bg-orange-500 text-white mt-1"
                      >
                        <AlertCircle className="mr-1 h-3 w-3" />
                        ~{daysToExpiry}d left
                      </Badge>
                    )}
                    {expiryStatus === 'near' && (
                      <Badge
                        variant="secondary"
                        className="bg-yellow-400 text-black mt-1"
                      >
                        <Clock className="mr-1 h-3 w-3" />
                        ~{daysToExpiry}d left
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
            Recorded
          </Button>
        ),
        cell: ({ row }) => {
          const date = (row.getValue('date') as any)?.toDate();
          return (
            <div className="text-right">
              {date ? format(date, 'PP') : 'Pending...'}
            </div>
          );
        },
      },
      {
        id: 'actions',
        cell: ({ row }) => {
          const movement = row.original;
          return (
            <div className="text-right">
              <StockMovementDetailsDialog
                movement={movement}
                products={products}
              >
                <Button variant="ghost" size="icon">
                  <EyeIcon className="h-4 w-4" />
                </Button>
              </StockMovementDetailsDialog>
            </div>
          );
        },
      },
    ],
    [products]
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
        <CardTitle>Transaction History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="w-full">
          <div className="flex items-center justify-between py-4">
            <Input
              placeholder="Search all columns..."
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
                        Type <ChevronDown className="ml-2 h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuCheckboxItem
                            checked={table.getColumn('type')?.getFilterValue() === undefined}
                            onCheckedChange={() => table.getColumn('type')?.setFilterValue(undefined)}
                        >
                            All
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
                            Incoming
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
                            Outgoing
                        </DropdownMenuCheckboxItem>
                    </DropdownMenuContent>
                </DropdownMenu>
                <Button variant="outline" size="sm" onClick={handleExport}>
                    <Download className="mr-2 h-4 w-4" />
                    Export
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
        </div>
      </CardContent>
    </Card>
  );
}
