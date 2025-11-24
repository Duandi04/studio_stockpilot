
'use client';

import { useState, useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  collection,
  doc,
  setDoc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { useAuth, useFirestore } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Loader2, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Product } from '@/lib/types';
import { useTranslations } from 'next-intl';
import { generateProductDescription } from '@/ai/flows/generate-product-description';

const productSchema = z.object({
  name: z.string().min(1, 'Product name is required.'),
  sku: z.string().min(1, 'SKU is required.'),
  category: z.string().min(1, 'Category is required.'),
  safetyStock: z.coerce.number().min(0).default(5),
  fastMovingThreshold: z.coerce.number().min(1).default(25),
  unit: z.string().min(1, 'Unit is required.'),
  description: z.string().optional(),
});

type ProductFormData = z.infer<typeof productSchema>;

interface ProductFormProps {
  mode?: 'add' | 'edit';
  product?: Product & { stockLevel?: number };
  children: React.ReactNode;
}

function GenerateDescriptionDialog({ children, onGenerate, form }: { children: React.ReactNode, onGenerate: (desc: string) => void, form: any }) {
    const t = useTranslations("ProductsPage.form.ai_dialog");
    const [open, setOpen] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [additionalDetails, setAdditionalDetails] = useState('');
    
    const productName = useWatch({ control: form.control, name: 'name' });
    const category = useWatch({ control: form.control, name: 'category' });

    const handleGenerate = async () => {
        if (!productName || !category) {
            // This should ideally be handled by disabling the button
            return;
        }
        setIsGenerating(true);
        try {
            const result = await generateProductDescription({
                productName,
                category,
                additionalDetails,
            });
            onGenerate(result.description);
            setOpen(false);
        } catch (error) {
            console.error(error);
        } finally {
            setIsGenerating(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('title')}</DialogTitle>
                    <DialogDescription>{t('description')}</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="p-4 rounded-md border bg-muted/50 text-sm">
                        <p><strong>{t('product_name')}:</strong> {productName || t('not_set')}</p>
                        <p><strong>{t('category')}:</strong> {category || t('not_set')}</p>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="additional-details">{t('details_label')}</Label>
                        <Textarea 
                            id="additional-details"
                            placeholder={t('details_placeholder')}
                            value={additionalDetails}
                            onChange={(e) => setAdditionalDetails(e.target.value)}
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setOpen(false)}>{t('cancel')}</Button>
                    <Button onClick={handleGenerate} disabled={isGenerating || !productName || !category}>
                        {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {t('generate')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export function ProductForm({
  mode = 'add',
  product,
  children,
}: ProductFormProps) {
  const t = useTranslations("ProductsPage.form");
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
  });

  useEffect(() => {
    if (open) {
      if (mode === 'edit' && product) {
        form.reset({
          name: product.name || '',
          sku: product.sku || '',
          category: product.category || '',
          safetyStock: product.safetyStock ?? 5,
          fastMovingThreshold: product.fastMovingThreshold ?? 25,
          unit: product.unit || 'pcs',
          description: product.description || '',
        });
      } else {
        form.reset({
          name: '',
          sku: '',
          category: '',
          safetyStock: 5,
          fastMovingThreshold: 25,
          unit: 'pcs',
          description: '',
        });
      }
    }
  }, [open, mode, product, form]);

  const onSubmit = async (data: ProductFormData) => {
    if (!firestore || !auth?.currentUser) {
      toast({
        variant: 'destructive',
        title: t('toast_error_title'),
        description: t('toast_auth_error_desc'),
      });
      return;
    }
    setIsSubmitting(true);
    
    if (mode === 'add') {
      await handleAddProduct(data);
    } else {
      await handleEditProduct(data);
    }
    
    setIsSubmitting(false);
  };

  const handleAddProduct = async (data: ProductFormData) => {
     try {
      const productId = doc(collection(firestore, 'products')).id;
      const productRef = doc(firestore, 'products', productId);
      
      await setDoc(productRef, {
        id: productId,
        name: data.name,
        sku: data.sku,
        category: data.category,
        unit: data.unit,
        safetyStock: data.safetyStock,
        fastMovingThreshold: data.fastMovingThreshold,
        description: data.description,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      toast({
        title: t('toast_add_success_title'),
        description: t('toast_add_success_desc', { name: data.name }),
      });
      setOpen(false);
    } catch (error: any) {
      console.error('Failed to save product:', error);
      toast({
        variant: 'destructive',
        title: t('toast_save_error_title'),
        description: error.message,
      });
    }
  }

  const handleEditProduct = async (data: ProductFormData) => {
      if (!product) return;
      try {
        const productRef = doc(firestore, 'products', product.id);
        await updateDoc(productRef, {
            name: data.name,
            sku: data.sku,
            category: data.category,
            safetyStock: data.safetyStock,
            fastMovingThreshold: data.fastMovingThreshold,
            unit: data.unit,
            description: data.description,
            updatedAt: serverTimestamp(),
        });
         toast({
            title: t('toast_edit_success_title'),
            description: t('toast_edit_success_desc', { name: data.name }),
        });
        setOpen(false);
      } catch (error: any) {
        console.error('Failed to update product:', error);
        toast({
            variant: 'destructive',
            title: t('toast_update_error_title'),
            description: error.message,
        });
      }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{mode === 'add' ? t('add_title') : t('edit_title')}</DialogTitle>
          <DialogDescription>
            {mode === 'add'
              ? t('add_desc')
              : t('edit_desc', { name: product?.name })}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4 max-h-[70vh] overflow-y-auto pr-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>{t('name_label')}</FormLabel>
                  <FormControl>
                      <Input placeholder={t('name_placeholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                  </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sku"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>SKU</FormLabel>
                  <FormControl>
                      <Input placeholder="IGB-001" {...field} />
                  </FormControl>
                  <FormMessage />
                  </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('category_label')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('category_placeholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                    <div className="flex items-center justify-between">
                        <FormLabel>{t('description_label')}</FormLabel>
                        <GenerateDescriptionDialog onGenerate={(desc) => form.setValue('description', desc)} form={form}>
                            <Button type="button" variant="outline" size="sm">
                                <Sparkles className="mr-2 h-4 w-4" />
                                {t('generate_ai_button')}
                            </Button>
                        </GenerateDescriptionDialog>
                    </div>
                  <FormControl>
                    <Textarea placeholder={t('description_placeholder')} {...field} rows={4} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-2 gap-4">
               <FormField
                control={form.control}
                name="safetyStock"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('safety_stock_label')}</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('unit_label')}</FormLabel>
                    <FormControl>
                      <Input placeholder={t('unit_placeholder')} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
             <FormField
                control={form.control}
                name="fastMovingThreshold"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('fast_moving_label')}</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                     <FormDescription>
                      {t('fast_moving_desc')}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />


            <DialogFooter className="sticky bottom-0 bg-background pt-4 pb-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                {t('cancel_button')}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {mode === 'add' ? t('save_button') : t('save_changes_button')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
