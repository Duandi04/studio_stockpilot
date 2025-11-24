
'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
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
import { Html5Qrcode, Html5QrcodeError, Html5QrcodeResult } from 'html5-qrcode';
import { useTranslations } from 'next-intl';

const QR_SCANNER_ID = "qr-code-reader";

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
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);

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

  const onIncomingSubmit = async (data: z.infer<typeof incomingSchema>>) => {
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

  const onOutgoingSubmit = async (data: z.infer<typeof outgoingSchema>>) => {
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

  const handleScanSuccess = useCallback((decodedText: string) => {
    if (!decodedText) return;
  
    const scannedBatchId = decodedText.trim();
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
  }, [batches, outgoingForm, t]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (isScanning) {
      const qrCodeRegion = document.getElementById(QR_SCANNER_ID);
      if (!qrCodeRegion) return;

      const html5QrCode = new Html5Qrcode(QR_SCANNER_ID, false);
      html5QrCodeRef.current = html5QrCode;

      const qrboxFunction = (viewfinderWidth: number, viewfinderHeight: number) => {
        const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
        const qrboxSize = Math.floor(minEdge * 0.7);
        return { width: qrboxSize, height: qrboxSize };
      };
      
      const config = { fps: 10, qrbox: qrboxFunction, experimentalFeatures: { useBarCodeDetectorIfSupported: true } };

      const onScanSuccess = (decodedText: string, result: Html5QrcodeResult) => {
        handleScanSuccess(decodedText);
      };
  
      const onScanError = (errorMessage: string, error: Html5QrcodeError) => {
        // This callback is called frequently, so we don't log every error.
      };

      html5QrCode.start(
        { facingMode: "environment" },
        config,
        onScanSuccess,
        onScanError
      ).catch((err) => {
        const errorMessage = (err instanceof Error) ? err.message : String(err);
        toast({
            variant: 'destructive',
            title: t('toast_camera_start_error_title'),
            description: errorMessage || t('toast_camera_start_error_desc')
        });
        setIsScanning(false);
      });

    } else {
      if (html5QrCodeRef.current?.isScanning) {
        html5QrCodeRef.current.stop()
          .catch(err => {
            console.warn("QR Scanner stop failed on cleanup.", err);
          });
      }
    }
    
    return () => {
      if (html5QrCodeRef.current?.isScanning) {
        html5QrCodeRef.current.stop()
          .catch(err => {
            console.warn("QR Scanner stop failed on unmount.", err);
          });
      }
    };
  }, [isScanning, handleScanSuccess, t]);


  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Use a temporary element for file scanning as the primary element might not be in the DOM
    const fileScannerElementId = "file-scanner-region";
    let fileScannerElement = document.getElementById(fileScannerElementId);
    if (!fileScannerElement) {
        fileScannerElement = document.createElement('div');
        fileScannerElement.id = fileScannerElementId;
        fileScannerElement.style.display = 'none';
        document.body.appendChild(fileScannerElement);
    }
    
    const fileQrCode = new Html5Qrcode(fileScannerElementId);

    try {
        const decodedText = await fileQrCode.scanFile(file, false);
        handleScanSuccess(decodedText);
    } catch (error) {
        console.error("Failed to scan image:", error);
        toast({
            variant: "destructive",
            title: t('toast_upload_scan_error_title'),
            description: t('toast_upload_scan_error_desc'),
        });
    } finally {
        if(fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        if (fileScannerElement) {
            fileScannerElement.remove();
        }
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
                            {batches.filter(b => b.remainingQuantity > 0).map((b) => {
                              const product = products.find(
                                (p) => p.id === b.productId
                              );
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
                <div id={QR_SCANNER_ID} className="w-full h-full" />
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
