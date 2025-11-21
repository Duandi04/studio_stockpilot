'use client';

import { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { products, stockMovements, productBatches } from '@/lib/data';
import type { StockMovement } from '@/lib/types';
import { useUser } from '@/firebase';
import { format } from 'date-fns';
import { QrCode as QrCodeIcon } from '@/components/qr-code';
import {
  Download,
  ScanLine,
  FileSpreadsheet,
  CalendarIcon,
  Printer,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Calendar } from '@/components/ui/calendar';
import QRCode from 'qrcode.react';

export function StockClient() {
  const { user } = useUser();
  const [selectedProduct, setSelectedProduct] = useState('');
  const [selectedBatch, setSelectedBatch] = useState('');
  const [selectedMovement, setSelectedMovement] = useState<StockMovement | null>(
    null
  );
  const [isQrDialogOpen, setIsQrDialogOpen] = useState(false);

  const handleScan = () => {
    const randomBatch =
      productBatches[Math.floor(Math.random() * productBatches.length)];
    setSelectedProduct(randomBatch.productId);
    setSelectedBatch(randomBatch.id);
  };

  const handleExport = (format: 'csv' | 'excel') => {
    const headers = [
      'ID',
      'Product Name',
      'SKU',
      'Type',
      'Quantity',
      'Unit',
      'Batch ID',
      'User',
      'Timestamp',
    ];
    const rows = stockMovements.map((movement) => {
      const product = products.find((p) => p.id === movement.productId);
      return [
        movement.id,
        product?.name,
        product?.sku,
        movement.type,
        movement.quantity,
        product?.unit,
        movement.batchId,
        movement.user,
        movement.timestamp.toISOString(),
      ]
        .map((val) => `"${String(val ?? '').replace(/"/g, '""')}"`)
        .join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `stock_movements.${format === 'excel' ? 'csv' : 'csv'}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleViewQr = (movement: StockMovement) => {
    setSelectedMovement(movement);
    setIsQrDialogOpen(true);
  };
  
  const handlePrintQr = () => {
    const qrCodeElement = document.getElementById('qr-code-to-print');
    if (qrCodeElement && selectedMovement) {
      const product = products.find(p => p.id === selectedMovement.productId);
      const printWindow = window.open('', '', 'height=400,width=400');
      if (printWindow) {
        printWindow.document.write('<html><head><title>Print QR Code</title>');
        printWindow.document.write('<style>body { text-align: center; font-family: sans-serif; }</style>');
        printWindow.document.write('</head><body>');
        printWindow.document.write(`<h3>${product?.name || 'Transaction'}</h3>`);
        printWindow.document.write(`<p>ID: ${selectedMovement.id}</p>`);
        printWindow.document.write(qrCodeElement.innerHTML);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        printWindow.close();
      }
    }
  };

  return (
    <>
      <Tabs defaultValue="incoming">
        <div className="flex items-center">
          <TabsList>
            <TabsTrigger value="incoming">Incoming Batch</TabsTrigger>
            <TabsTrigger value="outgoing">Outgoing Batch</TabsTrigger>
          </TabsList>
          <div className="ml-auto flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-8 gap-1"
              onClick={() => handleExport('csv')}
            >
              <Download className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Export CSV
              </span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 gap-1"
              onClick={() => handleExport('excel')}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Export Excel
              </span>
            </Button>
          </div>
        </div>
        <TabsContent value="incoming">
          <Card>
            <CardHeader>
              <CardTitle>Record Incoming Stock</CardTitle>
              <CardDescription>
                Log a new batch of items arriving in your inventory.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3">
                <Label htmlFor="product-in">Product</Label>
                <Select>
                  <SelectTrigger id="product-in" aria-label="Select product">
                    <SelectValue placeholder="Select a product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="grid gap-3">
                  <Label htmlFor="quantity-in">Quantity</Label>
                  <Input id="quantity-in" type="number" placeholder="0" />
                </div>
                <div className="grid gap-3">
                  <Label>Production Date</Label>
                  <DatePicker />
                </div>
                <div className="grid gap-3">
                  <Label>Expiry Date</Label>
                  <DatePicker />
                </div>
              </div>
              <div className="flex items-center gap-4 pt-4">
                <QrCodeIcon className="w-24 h-24 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  A unique QR code will be generated for this batch upon saving.
                </p>
              </div>
            </CardContent>
            <CardFooter>
              <Button>Save Incoming Batch</Button>
            </CardFooter>
          </Card>
        </TabsContent>
        <TabsContent value="outgoing">
          <Card>
            <CardHeader>
              <CardTitle>Record Outgoing Stock</CardTitle>
              <CardDescription>
                Log items leaving your inventory. Scan a batch QR code to
                begin.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3">
                <Label htmlFor="product-out">Product Batch</Label>
                <div className="flex gap-2">
                  <Select
                    value={selectedBatch}
                    onValueChange={setSelectedBatch}
                  >
                    <SelectTrigger
                      id="product-out"
                      aria-label="Select batch"
                    >
                      <SelectValue placeholder="Scan QR or select a batch" />
                    </SelectTrigger>
                    <SelectContent>
                      {productBatches.map((b) => {
                        const product = products.find(
                          (p) => p.id === b.productId
                        );
                        return (
                          <SelectItem key={b.id} value={b.id}>
                            {product?.name} - Batch: {b.id} (Expires:{' '}
                            {format(b.expiryDate, 'PP')})
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="icon" onClick={handleScan}>
                    <ScanLine className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="grid gap-3">
                <Label htmlFor="quantity-out">Quantity</Label>
                <Input id="quantity-out" type="number" placeholder="0" />
              </div>
            </CardContent>
            <CardFooter>
              <Button>Save Outgoing Stock</Button>
            </CardFooter>
          </Card>
        </TabsContent>
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Transaction History</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="hidden sm:table-cell">Type</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    Quantity
                  </TableHead>
                  <TableHead className="hidden md:table-cell">
                    Batch ID
                  </TableHead>
                  <TableHead className="hidden md:table-cell">User</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                   <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stockMovements.map((movement) => {
                  const product = products.find(
                    (p) => p.id === movement.productId
                  );
                  return (
                    <TableRow key={movement.id}>
                      <TableCell>
                        <div className="font-medium">
                          {product?.name ?? 'Unknown'}
                        </div>
                        <div className="hidden text-sm text-muted-foreground md:inline">
                          {product?.sku}
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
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
                      <TableCell className="hidden sm:table-cell">
                        {movement.quantity} {product?.unit}
                      </TableCell>
                      <TableCell className="hidden md:table-cell font-mono text-xs">
                        {movement.batchId}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {movement.user}
                      </TableCell>
                      <TableCell className="text-right">
                        {format(movement.timestamp, 'PPP')}
                      </TableCell>
                       <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => handleViewQr(movement)}>
                          <QrCodeIcon className="h-4 w-4" />
                          <span className="sr-only">View QR Code</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </Tabs>
      <Dialog open={isQrDialogOpen} onOpenChange={setIsQrDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
            <DialogDescription>
              QR code and details for transaction ID: {selectedMovement?.id}
            </DialogDescription>
          </DialogHeader>
          {selectedMovement && (
            <div className="space-y-4 text-center">
              <div id="qr-code-to-print" className="inline-block p-4 bg-white rounded-lg">
                <QRCode value={selectedMovement.id} size={192} />
              </div>
              <div className="text-sm text-left bg-muted p-4 rounded-md">
                <p><strong>Product:</strong> {products.find(p => p.id === selectedMovement.productId)?.name}</p>
                <p><strong>Type:</strong> <span className={cn('font-semibold', selectedMovement.type === 'in' ? 'text-accent' : 'text-destructive')}>{selectedMovement.type.toUpperCase()}</span></p>
                <p><strong>Quantity:</strong> {selectedMovement.quantity}</p>
                <p><strong>Batch ID:</strong> <span className="font-mono text-xs">{selectedMovement.batchId}</span></p>
                <p><strong>User:</strong> {selectedMovement.user}</p>
                <p><strong>Date:</strong> {format(selectedMovement.timestamp, 'PPpp')}</p>
              </div>
            </div>
          )}
          <DialogFooter>
             <Button variant="outline" onClick={() => setIsQrDialogOpen(false)}>Close</Button>
            <Button onClick={handlePrintQr}>
              <Printer className="mr-2 h-4 w-4" />
              Print QR
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function DatePicker() {
  const [date, setDate] = useState<Date>();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={'outline'}
          className={cn(
            'w-full justify-start text-left font-normal',
            !date && 'text-muted-foreground'
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {date ? format(date, 'PPP') : <span>Pick a date</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar
          mode="single"
          selected={date}
          onSelect={setDate}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}
