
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
import type { StockMovement, Product, IncomingStock } from '@/lib/types';
import { useAuth, useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import {
  collection,
  doc,
  writeBatch,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import { format } from 'date-fns';
import { QrCode as QrCodeIcon } from '@/components/qr-code';
import {
  Download,
  ScanLine,
  FileSpreadsheet,
  CalendarIcon,
  Printer,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Calendar } from '@/components/ui/calendar';
import QRCode from 'qrcode.react';

interface StockClientProps {
  products: Product[];
  productBatches: IncomingStock[];
  stockMovements: (StockMovement & { type: 'in' | 'out', date: any })[];
}

export function StockClient({
  products,
  productBatches,
  stockMovements,
}: StockClientProps) {
  const { user } = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [selectedMovement, setSelectedMovement] =
    useState<(StockMovement & { type: 'in' | 'out', date: any }) | null>(null);
  const [isQrDialogOpen, setIsQrDialogOpen] = useState(false);

  // Incoming state
  const [incomingProduct, setIncomingProduct] = useState('');
  const [incomingQty, setIncomingQty] = useState('');
  const [isSavingIn, setIsSavingIn] = useState(false);

  // Outgoing state
  const [outgoingBatch, setOutgoingBatch] = useState('');
  const [outgoingQty, setOutgoingQty] = useState('');
  const [isSavingOut, setIsSavingOut] = useState(false);

  const handleSaveIncoming = async () => {
    if (
      !firestore ||
      !user ||
      !incomingProduct ||
      !incomingQty
    ) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please fill out all required fields.',
      });
      return;
    }

    setIsSavingIn(true);
    try {
      const batch = writeBatch(firestore);
      const quantity = parseInt(incomingQty, 10);
      
      const productDocRef = doc(firestore, 'products', incomingProduct);

      // Create Incoming Stock Record
      const incomingStockRef = doc(collection(firestore, `products/${incomingProduct}/incoming_stock`));
      const qrCodeContent = incomingStockRef.id;

      batch.set(incomingStockRef, {
        id: incomingStockRef.id,
        productId: incomingProduct,
        quantity: quantity,
        receivedDate: serverTimestamp(),
        userId: user.uid,
        qrCode: qrCodeContent,
      });

      // Update product stock level
      batch.update(productDocRef, {
        stockLevel: increment(quantity),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();

      toast({
        title: 'Batch Saved',
        description: 'Incoming stock has been recorded.',
      });
      // Reset form
      setIncomingProduct('');
      setIncomingQty('');
    } catch (error: any) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Save Failed',
        description: error.message,
      });
    } finally {
      setIsSavingIn(false);
    }
  };

  const handleSaveOutgoing = async () => {
    if (!firestore || !user || !outgoingBatch || !outgoingQty) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please select a batch and enter a quantity.',
      });
      return;
    }

    const batchToUpdate = productBatches.find((b) => b.id === outgoingBatch);
    const quantity = parseInt(outgoingQty, 10);

    if (!batchToUpdate || quantity > batchToUpdate.quantity) {
      toast({
        variant: 'destructive',
        title: 'Invalid Quantity',
        description: 'Outgoing quantity cannot exceed batch stock.',
      });
      return;
    }

    setIsSavingOut(true);
    try {
      const b = writeBatch(firestore);
      const productDocRef = doc(firestore, 'products', batchToUpdate.productId);
      const batchDocRef = doc(firestore, `products/${batchToUpdate.productId}/incoming_stock`, outgoingBatch);
      
      // Create Outgoing Stock Record
      const outgoingStockRef = doc(collection(firestore, `products/${batchToUpdate.productId}/outgoing_stock`));
      b.set(outgoingStockRef, {
        id: outgoingStockRef.id,
        productId: batchToUpdate.productId,
        quantity: quantity,
        shippedDate: serverTimestamp(),
        userId: user.uid,
        qrCode: outgoingBatch, // Reference the incoming batch QR code
      });

      // Decrement incoming_stock quantity
      b.update(batchDocRef, {
        quantity: increment(-quantity)
      });
      
      // Update product's total stockLevel
      b.update(productDocRef, {
        stockLevel: increment(-quantity),
        updatedAt: serverTimestamp(),
      });

      await b.commit();
      toast({
        title: 'Batch Saved',
        description: 'Outgoing stock has been recorded.',
      });
      setOutgoingBatch('');
      setOutgoingQty('');
    } catch (error: any) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Save Failed',
        description: error.message,
      });
    } finally {
      setIsSavingOut(false);
    }
  };

  const handleScan = () => {
    const availableBatches = productBatches.filter(b => b.quantity > 0);
    if (availableBatches.length === 0) {
      toast({
        variant: 'destructive',
        title: 'No Batches Available',
        description: 'There are no stock batches available to scan.',
      });
      return;
    }
    const randomBatch = availableBatches[Math.floor(Math.random() * availableBatches.length)];
    setOutgoingBatch(randomBatch.id);
    toast({
      title: 'Batch Scanned',
      description: `Simulated scan of batch: ${randomBatch.id.substring(
        0,
        8
      )}...`,
    });
  };

  const handleExport = (format: 'csv' | 'excel') => {
    // Note: This exports a CSV file for both options, as true .xlsx generation is complex on the client.
    const headers = [
      'ID',
      'Product Name',
      'SKU',
      'Type',
      'Quantity',
      'Unit',
      'User',
      'Date',
      'QR Code'
    ];
    const rows = stockMovements.map((movement) => {
      const product = products.find((p) => p.id === movement.productId);
      const date = movement.date
        ? (movement.date as any).toDate().toISOString()
        : new Date().toISOString();
      return [
        movement.id,
        product?.name,
        product?.sku,
        movement.type,
        movement.quantity,
        product?.unit,
        movement.userId,
        date,
        movement.qrCode
      ]
        .map((val) => `"${String(val ?? '').replace(/"/g, '""')}"`)
        .join(',');
    });

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `stock_movements_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleViewQr = (movement: StockMovement & { type: 'in' | 'out', date: any }) => {
    setSelectedMovement(movement);
    setIsQrDialogOpen(true);
  };

  const handlePrintQr = () => {
    const qrCodeElement = document.getElementById('qr-code-to-print');
    if (qrCodeElement && selectedMovement) {
      const product = products.find(
        (p) => p.id === selectedMovement.productId
      );
      const printWindow = window.open('', '', 'height=400,width=400');
      if (printWindow) {
        printWindow.document.write('<html><head><title>Print QR Code</title>');
        printWindow.document.write(
          '<style>body { text-align: center; font-family: sans-serif; }</style>'
        );
        printWindow.document.write('</head><body>');
        printWindow.document.write(
          `<h3>${product?.name || 'Transaction'}</h3>`
        );
        printWindow.document.write(`<p>ID: ${selectedMovement.qrCode}</p>`);
        printWindow.document.write(qrCodeElement.innerHTML);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        printWindow.close();
      }
    }
  };
  
  const getBatchForMovement = (movement: StockMovement | null) => {
    if (!movement) return null;
    return productBatches.find(b => b.id === movement.qrCode || b.id === movement.id) || null;
  }
  
  const getExpiryDate = (receivedDate: any) => {
      const date = receivedDate.toDate ? receivedDate.toDate() : new Date();
      // Simple logic: add 2 years for expiry.
      return new Date(new Date(date).setFullYear(new Date(date).getFullYear() + 2));
  }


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
                <Select
                  value={incomingProduct}
                  onValueChange={setIncomingProduct}
                >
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
              <div className="grid gap-3">
                  <Label htmlFor="quantity-in">Quantity</Label>
                  <Input
                    id="quantity-in"
                    type="number"
                    placeholder="0"
                    value={incomingQty}
                    onChange={(e) => setIncomingQty(e.target.value)}
                  />
                </div>
              <div className="flex items-center gap-4 pt-4">
                <QrCodeIcon className="w-24 h-24 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  A unique QR code will be generated for this batch upon saving.
                </p>
              </div>
            </CardContent>
            <CardFooter>
              <Button onClick={handleSaveIncoming} disabled={isSavingIn}>
                {isSavingIn && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save Incoming Batch
              </Button>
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
                  <Select value={outgoingBatch} onValueChange={setOutgoingBatch}>
                    <SelectTrigger id="product-out" aria-label="Select batch">
                      <SelectValue placeholder="Scan QR or select a batch" />
                    </SelectTrigger>
                    <SelectContent>
                      {productBatches.map((b) => {
                        const product = products.find(
                          (p) => p.id === b.productId
                        );
                        if (b.quantity <= 0) return null; // Don't show empty batches
                        const receivedDate = (b.receivedDate as any).toDate();
                        return (
                          <SelectItem key={b.id} value={b.id}>
                            {product?.name} - Batch: {b.id.substring(0, 8)}...
                            (Qty: {b.quantity}, Received:{' '}
                            {format(receivedDate, 'PP')})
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
                <Input
                  id="quantity-out"
                  type="number"
                  placeholder="0"
                  value={outgoingQty}
                  onChange={(e) => setOutgoingQty(e.target.value)}
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button onClick={handleSaveOutgoing} disabled={isSavingOut}>
                 {isSavingOut && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save Outgoing Stock
              </Button>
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
                  const timestamp = (movement.date as any)?.toDate();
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
                       <TableCell className="hidden md:table-cell">
                        {/* In a real app, you'd fetch user details based on movement.userId */}
                        {movement.userId.substring(0,8)}...
                      </TableCell>
                      <TableCell className="text-right">
                        {timestamp ? format(timestamp, 'PP') : '...'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleViewQr(movement)}
                        >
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
              QR code and details for transaction ID: {selectedMovement?.id.substring(0, 8)}...
            </DialogDescription>
          </DialogHeader>
          {selectedMovement && (
            <div className="space-y-4 text-center">
              <div
                id="qr-code-to-print"
                className="inline-block p-4 bg-white rounded-lg"
              >
                <QRCode value={selectedMovement.qrCode} size={192} />
              </div>
              <div className="text-sm text-left bg-muted p-4 rounded-md space-y-1">
                <p>
                  <strong>Product:</strong>{' '}
                  {products.find((p) => p.id === selectedMovement.productId)
                    ?.name}
                </p>
                <p>
                  <strong>Type:</strong>{' '}
                  <span
                    className={cn(
                      'font-semibold',
                      selectedMovement.type === 'in'
                        ? 'text-accent'
                        : 'text-destructive'
                    )}
                  >
                    {selectedMovement.type.toUpperCase()}
                  </span>
                </p>
                <p>
                  <strong>Quantity:</strong> {selectedMovement.quantity}
                </p>
                <p>
                  <strong>QR Code Value:</strong>{' '}
                  <span className="font-mono text-xs">
                    {selectedMovement.qrCode}
                  </span>
                </p>
                 {getBatchForMovement(selectedMovement)?.receivedDate &&
                  <p>
                    <strong>Production/Received Date:</strong> {format((getBatchForMovement(selectedMovement)?.receivedDate as any).toDate(), 'PP')}
                  </p>
                 }
                 {getBatchForMovement(selectedMovement)?.receivedDate &&
                  <p>
                    <strong>Est. Expiry Date:</strong> {format(getExpiryDate(getBatchForMovement(selectedMovement)?.receivedDate), 'PP')}
                  </p>
                 }
                <p>
                  <strong>User ID:</strong> <span className="font-mono text-xs">{selectedMovement.userId}</span>
                </p>
                <p>
                  <strong>Date:</strong>{' '}
                  {format(
                    (selectedMovement.date as any).toDate(),
                    'PPpp'
                  )}
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsQrDialogOpen(false)}
            >
              Close
            </Button>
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
