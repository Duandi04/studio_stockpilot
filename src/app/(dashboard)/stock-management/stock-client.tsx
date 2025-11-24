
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Product, BatchSummary, StockMovement } from '@/lib/types';
import { useAuth, useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import {
  collection,
  doc,
  writeBatch,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import {
  Loader2,
  QrCode as QrCodeIcon,
  ScanLine,
  CalendarIcon,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { StockMovementsDataTable } from './stock-movements-data-table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import QrScanner from 'react-qr-scanner';


interface StockClientProps {
  products: Product[];
  batches: BatchSummary[];
  movements: StockMovement[];
}

const incomingSchema = z.object({
  productId: z.string().min(1, 'Product is required.'),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1.'),
  productionDate: z.date().optional(),
  expiryDate: z.date().optional(),
});

const outgoingSchema = z.object({
  batchId: z.string().min(1, 'Product batch is required.'),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1.'),
});


export function StockClient({
  products,
  batches,
  movements,
}: StockClientProps) {
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isScanning, setIsScanning] = useState(false);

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
    const user = auth.currentUser;
    if (!firestore || !user) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'User or database not available. Please try again.',
      });
      return;
    }

    incomingForm.clearErrors();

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
        productionDate: data.productionDate,
        expiryDate: data.expiryDate,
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
      incomingForm.reset({ productId: '', quantity: 0 });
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
    const user = auth.currentUser;
    if (!firestore || !user ) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'User or database not available. Please try again.',
      });
      return;
    }
    
    outgoingForm.clearErrors();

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
      outgoingForm.reset({ batchId: '', quantity: 0 });
    } catch (error: any) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Save Failed',
        description: error.message,
      });
    }
  };

  const handleScanSuccess = (result: any) => {
    if (result) {
      const scannedBatchId = result.text;
      const isValidBatch = batches.some(b => b.id === scannedBatchId && b.remainingQuantity > 0);

      if (isValidBatch) {
        outgoingForm.setValue('batchId', scannedBatchId);
        setIsScanning(false);
        toast({
          title: 'Scan Successful',
          description: `Batch ID: ${scannedBatchId.substring(0, 8)}... populated.`,
        });
      } else {
        toast({
          variant: 'destructive',
          title: 'Invalid Batch',
          description: 'The scanned QR code does not correspond to a valid batch with available stock.',
        });
      }
    }
  };

  const handleScanError = (error: any) => {
    console.error('QR Scan Error:', error);
    if (error.name === 'NotAllowedError') {
      toast({
        variant: 'destructive',
        title: 'Camera Access Denied',
        description: 'Please grant camera permission in your browser settings.',
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Scan Error',
        description: 'Could not scan the QR code. Please try again.',
      });
    }
    setIsScanning(false);
  };

  
  return (
    <div className="space-y-6">
      <Tabs defaultValue="incoming">
        <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="incoming">Incoming Batch</TabsTrigger>
            <TabsTrigger value="outgoing">Outgoing Batch</TabsTrigger>
        </TabsList>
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
                        <Select onValueChange={field.onChange} value={field.value}>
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
                  <div className="grid md:grid-cols-2 gap-4">
                    <FormField
                      control={incomingForm.control}
                      name="productionDate"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Production Date</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  {field.value ? (
                                    format(field.value, "PPP")
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={incomingForm.control}
                      name="expiryDate"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Expiry Date</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  {field.value ? (
                                    format(field.value, "PPP")
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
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
                        <Select onValueChange={field.onChange} value={field.value}>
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
                              if (b.remainingQuantity <= 0) return null;
                              return (
                                <SelectItem key={b.id} value={b.id}>
                                  {product?.name} - Batch: {b.id.substring(0, 8)}...
                                  (Qty: {b.remainingQuantity})
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                        <Button type="button" variant="outline" size="icon" onClick={() => setIsScanning(true)}>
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
      </Tabs>

      <Dialog open={isScanning} onOpenChange={setIsScanning}>
        <DialogContent className="max-w-md">
            <DialogHeader>
                <DialogTitle>Scan Batch QR Code</DialogTitle>
                <DialogDescription>
                    Position the QR code within the frame to scan it.
                </DialogDescription>
            </DialogHeader>
            <div className="p-4 rounded-lg overflow-hidden relative aspect-square">
                 <QrScanner
                    delay={300}
                    onError={handleScanError}
                    onScan={handleScanSuccess}
                    style={{ width: '100%' }}
                    constraints={{
                        video: { facingMode: 'environment' }
                    }}
                 />
                 <div className="absolute inset-0 border-4 border-primary/50 rounded-lg pointer-events-none" />
            </div>
             <Button variant="outline" onClick={() => setIsScanning(false)}>
                <X className="mr-2 h-4 w-4" />
                Cancel
            </Button>
        </DialogContent>
      </Dialog>


      <StockMovementsDataTable movements={movements} products={products} />
    </div>
  );
}
