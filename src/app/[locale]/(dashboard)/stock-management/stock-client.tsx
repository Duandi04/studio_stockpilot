'use client';

import React, { useState, useEffect, useRef } from 'react';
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
} from 'firebase/firestore';
import {
  Loader2,
  QrCode as QrCodeIcon,
  ScanLine,
  CalendarIcon,
  X,
  Upload,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { StockMovementsDataTable } from './stock-movements-data-table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import QrScanner from 'qr-scanner';
import { useTranslations } from 'next-intl';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';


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
  const t = useTranslations("StockManagementPage.client");
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isScanning, setIsScanning] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState(true);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCameraLoading, setIsCameraLoading] = useState(false);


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
        title: t('toast_missing_info_title'),
        description: t('toast_missing_info_desc'),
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

      await batch.commit();

      toast({
        title: t('toast_incoming_success_title'),
        description: t('toast_incoming_success_desc'),
      });
      incomingForm.reset({ productId: '', quantity: 0, productionDate: undefined, expiryDate: undefined });
    } catch (error: any) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: t('toast_save_failed_title'),
        description: error.message,
      });
    }
  };

  const onOutgoingSubmit = async (data: z.infer<typeof outgoingSchema>) => {
    const user = auth.currentUser;
    if (!firestore || !user ) {
      toast({
        variant: 'destructive',
        title: t('toast_missing_info_title'),
        description: t('toast_missing_info_desc'),
      });
      return;
    }
    
    outgoingForm.clearErrors();

    const batchToUpdate = batches.find((b) => b.id === data.batchId);
    
    if (!batchToUpdate || data.quantity > batchToUpdate.remainingQuantity) {
      outgoingForm.setError('quantity', {
        type: 'manual',
        message: t('quantity_error_message', { quantity: batchToUpdate?.remainingQuantity || 0 }),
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

      await b.commit();
      toast({
        title: t('toast_outgoing_success_title'),
        description: t('toast_outgoing_success_desc'),
      });
      outgoingForm.reset({ batchId: '', quantity: 0 });
    } catch (error: any) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: t('toast_save_failed_title'),
        description: error.message,
      });
    }
  };

  const handleScanSuccess = (result: QrScanner.ScanResult | string) => {
    const scannedText = typeof result === 'string' ? result : result.data;
    
    if (!scannedText || typeof scannedText !== 'string' || !scannedText.trim()) {
        // Silently ignore empty or invalid scans
        return;
    }
    
    const scannedBatchId = scannedText.trim();
    const isValidBatch = batches.some(b => b.id === scannedBatchId && b.remainingQuantity > 0);

    if (isValidBatch) {
      outgoingForm.setValue('batchId', scannedBatchId);
      setIsScanning(false);
      toast({
        title: t('toast_scan_success_title'),
        description: t('toast_scan_success_desc', { batchId: scannedBatchId.substring(0, 8) }),
      });
    } else {
      toast({
        variant: 'destructive',
        title: t('toast_invalid_batch_title'),
        description: t('toast_invalid_batch_desc'),
      });
    }
  };

  const handleScanError = (error: any) => {
    console.error('QR Scan Error:', error);
    let title = t('toast_scan_error_title');
    let description = t('toast_scan_error_desc');

    if (error) {
        if (error.name === 'NotAllowedError' || error === 'NotAllowedError') {
            title = t('toast_camera_denied_title');
            description = t('toast_camera_denied_desc');
            setHasCameraPermission(false);
        } else if (error.name === 'NotFoundError' || (error.message && error.message.includes('Device not found'))) {
            title = t('toast_camera_not_found_title');
            description = t('toast_camera_not_found_desc');
        } else if (error.message && (error.message.toLowerCase().includes('could not start video source') || error === 'Scanner error: NotAllowedError')) {
            title = t('toast_camera_start_error_title');
            description = t('toast_camera_start_error_desc');
            setHasCameraPermission(false);
        }
    }
    
    toast({
      variant: 'destructive',
      title: title,
      description: description,
    });
    
    setIsCameraLoading(false);
    setIsScanning(false);
  };
  
   useEffect(() => {
    if (!isScanning) return;

    let qrScanner: QrScanner | null = null;
    let stream: MediaStream | null = null;
    let animationFrameId: number;

    const startScanner = async () => {
        if (!videoRef.current) return;
        setIsCameraLoading(true);
        setHasCameraPermission(true);

        try {
            stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
            videoRef.current.srcObject = stream;
            
            // Wait for video to start playing to get dimensions
            await videoRef.current.play();
            setIsCameraLoading(false);

            qrScanner = new QrScanner(
                videoRef.current,
                handleScanSuccess,
                {
                    onDecodeError: (err) => {
                        // Ignore common "No QR code found" errors to avoid spamming toast
                        if (err.toLowerCase().includes('no qr code found')) return;
                        handleScanError(err);
                    },
                    highlightScanRegion: true,
                    highlightCodeOutline: true,
                }
            );
            await qrScanner.start();

        } catch (err) {
            handleScanError(err);
        }
    };
    
    startScanner();

    return () => {
        if (qrScanner) {
            qrScanner.stop();
            qrScanner.destroy();
        }
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
        if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
        }
    };
}, [isScanning]);


  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const result = await QrScanner.scanImage(file, { returnDetailedScanResult: true });
      handleScanSuccess(result);
    } catch (error: any) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: t('toast_upload_scan_error_title'),
        description: t('toast_upload_scan_error_desc'),
      });
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  
  return (
    <div className="space-y-6">
      <Tabs defaultValue="incoming">
        <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="incoming">{t('tab_incoming')}</TabsTrigger>
            <TabsTrigger value="outgoing">{t('tab_outgoing')}</TabsTrigger>
        </TabsList>
        <TabsContent value="incoming">
          <Card>
            <Form {...incomingForm}>
              <form onSubmit={incomingForm.handleSubmit(onIncomingSubmit)}>
                <CardHeader>
                  <CardTitle>{t('incoming_title')}</CardTitle>
                  <CardDescription>
                    {t('incoming_desc')}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={incomingForm.control}
                    name="productId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('product_label')}</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={t('product_placeholder')} />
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
                        <FormLabel>{t('quantity_label')}</FormLabel>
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
                          <FormLabel>{t('production_date_label')}</FormLabel>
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
                                    <span>{t('pick_date_placeholder')}</span>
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
                          <FormLabel>{t('expiry_date_label')}</FormLabel>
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
                                    <span>{t('pick_date_placeholder')}</span>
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
                      {t('qr_code_desc')}
                    </p>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button type="submit" disabled={incomingForm.formState.isSubmitting}>
                    {incomingForm.formState.isSubmitting && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    {t('save_incoming_button')}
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
                  <CardTitle>{t('outgoing_title')}</CardTitle>
                  <CardDescription>
                    {t('outgoing_desc')}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={outgoingForm.control}
                    name="batchId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('batch_label')}</FormLabel>
                        <div className="flex gap-2">
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={t('batch_placeholder')} />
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
                                  {product?.name} - {t('batch_item_id', { id: b.id.substring(0, 8) })}
                                  ({t('batch_item_qty', { quantity: b.remainingQuantity })})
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
                        <FormLabel>{t('quantity_label')}</FormLabel>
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
                    {t('save_outgoing_button')}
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
                <DialogTitle>{t('scan_dialog_title')}</DialogTitle>
                <DialogDescription>
                    {t('scan_dialog_desc')}
                </DialogDescription>
            </DialogHeader>
            <div className="p-4 rounded-lg overflow-hidden relative aspect-square bg-muted flex items-center justify-center">
                 <video ref={videoRef} className={cn("w-full h-full object-cover", { 'hidden': !hasCameraPermission || isCameraLoading })} autoPlay playsInline />
                 {isCameraLoading && <Loader2 className="h-8 w-8 animate-spin text-primary" />}
                 {!hasCameraPermission && (
                    <Alert variant="destructive">
                        <AlertTitle>{t('toast_camera_denied_title')}</AlertTitle>
                        <AlertDescription>
                            {t('toast_camera_denied_desc')}
                        </AlertDescription>
                    </Alert>
                 )}
                 <div className="absolute inset-0 border-4 border-primary/50 rounded-lg pointer-events-none" />
            </div>
             <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />
            <Button variant="outline" onClick={handleUploadClick}>
              <Upload className="mr-2 h-4 w-4" />
              {t('upload_button')}
            </Button>
             <Button variant="outline" onClick={() => setIsScanning(false)}>
                <X className="mr-2 h-4 w-4" />
                {t('cancel_button')}
            </Button>
        </DialogContent>
      </Dialog>


      <StockMovementsDataTable movements={movements} products={products} />
    </div>
  );
}
