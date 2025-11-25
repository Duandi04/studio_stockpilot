
'use client';

import React, { useMemo } from 'react';
import { useForm } from 'react-hook-form';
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
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Product, StockMovement } from '@/lib/types';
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
  CalendarIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { StockMovementsDataTable } from '../stock-movements-data-table';
import { useTranslations } from 'next-intl';

interface IncomingClientProps {
  products: Product[];
  movements: StockMovement[];
}

const incomingSchema = z.object({
  productId: z.string().min(1, 'Product is required.'),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1.'),
  productionDate: z.date().optional(),
  expiryDate: z.date().optional(),
});


export function IncomingClient({
  products,
  movements,
}: IncomingClientProps) {
  const t = useTranslations("StockManagementPage.client");
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();

  const incomingForm = useForm<z.infer<typeof incomingSchema>>({
    resolver: zodResolver(incomingSchema),
    defaultValues: { productId: '', quantity: 0 },
  });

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
      
      const stockMovementsRef = collection(firestore, 'stock_movements');
      const incomingStockRef = doc(stockMovementsRef);

      batch.set(incomingStockRef, {
        id: incomingStockRef.id,
        productId: data.productId,
        type: 'incoming',
        quantity: data.quantity,
        date: serverTimestamp(),
        userId: user.uid,
        batchId: incomingStockRef.id, // For incoming, batchId is the same as the movement id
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

  return (
    <div className="space-y-6">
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

        <StockMovementsDataTable 
            movementType="incoming"
            movements={movements} 
            products={products} 
        />
    </div>
  );
}
