
'use client';

import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import type { StockMovement, Product, BatchSummary } from '@/lib/types';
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
  Printer,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import QRCode from 'qrcode.react';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

interface StockClientProps {
  products: Product[];
  batches: BatchSummary[];
  stockMovements: StockMovement[];
}

const incomingSchema = z.object({
  productId: z.string().min(1, 'Product is required.'),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1.'),
});

const outgoingSchema = z.object({
  batchId: z.string().min(1, 'Product batch is required.'),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1.'),
});

export function StockClient({
  products,
  batches,
  stockMovements,
}: StockClientProps) {
  const { user } = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [selectedMovement, setSelectedMovement] =
    useState<StockMovement | null>(null);
  const [isQrDialogOpen, setIsQrDialogOpen] = useState(false);

  const incomingForm = useForm<z.infer<typeof incomingSchema>>({
    resolver: zodResolver(incomingSchema),
    defaultValues: { productId: '', quantity: 0 },
  });

  const outgoingForm = useForm<z.infer<typeof outgoingSchema>>({
    resolver: zodResolver(outgoingSchema),
    defaultValues: { batchId: '', quantity: 0 },
  });

  const watchedOutgoingBatchId = useWatch({
    control: outgoingForm.control,
    name: 'batchId',
  });

  const selectedBatchForOutgoing = batches.find(b => b.id === watchedOutgoingBatchId);


  const onIncomingSubmit = async (data: z.infer<typeof incomingSchema>) => {
    if (!firestore || !user) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'User or database not available.',
      });
      return;
    }

    try {
      const batch = writeBatch(firestore);
      
      const productDocRef = doc(firestore, 'products', data.productId);
      const stockMovementsRef = collection(firestore, 'stock_movements');
      const incomingStockRef = doc(stockMovementsRef);
      const batchId = incomingStockRef.id;

      batch.set(incomingStockRef, {
        id: incomingStockRef.id,
        productId: data.productId,
        type: 'incoming',
        quantity: data.quantity,
        date: serverTimestamp(),
        userId: user.uid,
        batchId: batchId,
      });

      batch.update(productDocRef, {
        stockLevel: increment(data.quantity),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();

      toast({
        title: 'Batch Saved',
        description: 'Incoming stock has been recorded.',
      });
      incomingForm.reset();
    } catch (error: any) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Save Failed',
        description: error.message,
      });
    }
  };

  const onOutgoingSubmit = async (data: z.infer<typeof outgoingSchema>) => {
    if (!firestore || !user ) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please fill out all fields.',
      });
      return;
    }

    const batchToUpdate = batches.find((b) => b.id === data.batchId);
    
    if (!batchToUpdate || data.quantity > batchToUpdate.remainingQuantity) {
      outgoingForm.setError('quantity', {
        type: 'manual',
        message: `Quantity cannot exceed remaining stock of ${batchToUpdate?.remainingQuantity || 0}.`,
      });
      return;
    }

    try {
      const b = writeBatch(firestore);
      const productDocRef = doc(firestore, 'products', batchToUpdate.productId);
      
      const outgoingStockRef = doc(collection(firestore, 'stock_movements'));
      b.set(outgoingStockRef, {
        id: outgoingStockRef.id,
        productId: batchToUpdate.productId,
        type: 'outgoing',
        quantity: data.quantity,
        date: serverTimestamp(),
        userId: user.uid,
        batchId: data.batchId,
      });
      
      b.update(productDocRef, {
        stockLevel: increment(-data.quantity),
        updatedAt: serverTimestamp(),
      });

      await b.commit();
      toast({
        title: 'Batch Saved',
        description: 'Outgoing stock has been recorded.',
      });
      outgoingForm.reset();
    } catch (error: any) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Save Failed',
        description: error.message,
      });
    }
  };

  const handleScan = () => {
    const availableBatches = batches.filter(b => b.remainingQuantity > 0);
    if (availableBatches.length === 0) {
      toast({
        variant: 'destructive',
        title: 'No Batches Available',
        description: 'There are no stock batches available to scan.',
      });
      return;
    }
    const randomBatch = availableBatches[Math.floor(Math.random() * availableBatches.length)];
    outgoingForm.setValue('batchId', randomBatch.id);
    toast({
      title: 'Batch Scanned',
      description: `Simulated scan of batch: ${randomBatch.id.substring(
        0,
        8
      )}...`,
    });
  };

  const handleExport = () => {
    const headers = [
      'ID',
      'Product Name',
      'SKU',
      'Type',
      'Quantity',
      'Unit',
      'User',
      'Date',
      'Batch ID'
    ];
    const rows = stockMovements.map((movement) => {
      const product = products.find((p) => p.id === movement.productId);
      const date = (movement.date as any)?.toDate?.().toISOString() || new Date().toISOString();
      return [
        movement.id,
        product?.name,
        product?.sku,
        movement.type,
        movement.quantity,
        product?.unit,
        movement.userId,
        date,
        movement.batchId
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

  const handleViewQr = (movement: StockMovement) => {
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
        printWindow.document.write(`<p>Batch ID: ${selectedMovement.batchId}</p>`);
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
    return batches.find(b => b.id === movement.batchId) || null;
  }
  
  const getExpiryDate = (receivedDate: any) => {
      const date = receivedDate?.toDate ? receivedDate.toDate() : new Date(receivedDate);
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
              onClick={handleExport}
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
            <Form {...incomingForm}>
              <form onSubmit={incomingForm.handleSubmit(onIncomingSubmit)}>
                <CardHeader>
                  <CardTitle>Record Incoming Stock</CardTitle>
                  <CardDescription>
                    Log a new batch of items arriving in your inventory. A new batch ID (and QR code) will be generated.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={incomingForm.control}
                    name="productId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Product</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a product" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {products.map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                {p.name} ({p.sku})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={incomingForm.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quantity</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex items-center gap-4 pt-4">
                    <QrCodeIcon className="w-24 h-24 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      A unique QR code for this batch will be generated upon saving.
                    </p>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button type="submit" disabled={incomingForm.formState.isSubmitting}>
                    {incomingForm.formState.isSubmitting && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Save Incoming Batch
                  </Button>
                </CardFooter>
              </form>
            </Form>
          </Card>
        </TabsContent>
        <TabsContent value="outgoing">
          <Card>
            <Form {...outgoingForm}>
              <form onSubmit={outgoingForm.handleSubmit(onOutgoingSubmit)}>
                <CardHeader>
                  <CardTitle>Record Outgoing Stock</CardTitle>
                  <CardDescription>
                    Log items leaving your inventory. Scan or select a batch to
                    begin.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={outgoingForm.control}
                    name="batchId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Product Batch</FormLabel>
                        <div className="flex gap-2">
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Scan QR or select a batch" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {batches.map((b) => {
                              const product = products.find(
                                (p) => p.id === b.productId
                              );
                              if (b.remainingQuantity <= 0) return null; // Don't show empty batches
                              return (
                                <SelectItem key={b.id} value={b.id}>
                                  {product?.name} - Batch: {b.id.substring(0, 8)}...
                                  (Qty: {b.remainingQuantity}, Received:{' '}
                                  {format(b.receivedDate, 'PP')})
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                        <Button type="button" variant="outline" size="icon" onClick={handleScan}>
                            <ScanLine className="h-4 w-4" />
                        </Button>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={outgoingForm.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quantity</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} 
                            max={selectedBatchForOutgoing?.remainingQuantity}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
                <CardFooter>
                  <Button type="submit" disabled={outgoingForm.formState.isSubmitting}>
                    {outgoingForm.formState.isSubmitting && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Save Outgoing Stock
                  </Button>
                </CardFooter>
              </form>
            </Form>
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
                            movement.type === 'incoming'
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
                <QRCode value={selectedMovement.batchId} size={192} />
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
                      selectedMovement.type === 'incoming'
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
                  <strong>Batch ID:</strong>{' '}
                  <span className="font-mono text-xs">
                    {selectedMovement.batchId}
                  </span>
                </p>
                 {getBatchForMovement(selectedMovement)?.receivedDate &&
                  <p>
                    <strong>Batch Received Date:</strong> {format(getBatchForMovement(selectedMovement)!.receivedDate, 'PP')}
                  </p>
                 }
                 {getBatchForMovement(selectedMovement)?.receivedDate &&
                  <p>
                    <strong>Est. Expiry Date:</strong> {format(getExpiryDate(getBatchForMovement(selectedMovement)!.receivedDate), 'PP')}
                  </p>
                 }
                <p>
                  <strong>User ID:</strong> <span className="font-mono text-xs">{selectedMovement.userId}</span>
                </p>
                <p>
                  <strong>Transaction Date:</strong>{' '}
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
