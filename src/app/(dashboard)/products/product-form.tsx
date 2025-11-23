
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  collection,
  doc,
  writeBatch,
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
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PlusCircle, Sparkles, Loader2, Pencil } from 'lucide-react';
import { generateProductDescription } from '@/ai/flows/generate-product-description';
import { useToast } from '@/hooks/use-toast';
import type { Product } from '@/lib/types';

const productSchema = z.object({
  name: z.string().min(1, 'Product name is required.'),
  sku: z.string().min(1, 'SKU is required.'),
  category: z.string().min(1, 'Category is required.'),
  description: z.string().optional(),
  initialStock: z.coerce.number().min(0).default(0),
  safetyStock: z.coerce.number().min(0).default(5),
  unit: z.string().min(1, 'Unit is required.'),
  imageUrl: z.string().url().optional(),
});

type ProductFormData = z.infer<typeof productSchema>;

interface ProductFormProps {
  mode?: 'add' | 'edit';
  product?: Product;
  children: React.ReactNode;
}

export function ProductForm({
  mode = 'add',
  product,
  children,
}: ProductFormProps) {
  const [open, setOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
  });

  useEffect(() => {
    if (mode === 'edit' && product) {
      form.reset({
        name: product.name,
        sku: product.sku,
        category: product.category,
        description: '', // Not editing description for now
        initialStock: product.stockLevel, // Field represents current stock in edit mode
        safetyStock: product.safetyStock,
        unit: product.unit,
        imageUrl: product.imageUrl,
      });
    } else {
      form.reset({
        name: '',
        sku: '',
        category: '',
        description: '',
        initialStock: 0,
        safetyStock: 5,
        unit: 'pcs',
        imageUrl: '',
      });
    }
  }, [open, mode, product, form]);

  const handleGenerateDescription = async () => {
    const productName = form.getValues('name');
    const category = form.getValues('category');

    if (!productName || !category) {
      toast({
        variant: 'destructive',
        title: 'Name and Category Required',
        description:
          'Please enter a product name and category before generating a description.',
      });
      return;
    }
    setIsGenerating(true);
    try {
      const result = await generateProductDescription({
        productName,
        category,
        additionalDetails: '',
      });
      if (result.description) {
        form.setValue('description', result.description);
      }
    } catch (error) {
      console.error('Failed to generate description:', error);
      toast({
        variant: 'destructive',
        title: 'AI Generation Failed',
        description: 'Could not generate a description. Please try again.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const onSubmit = async (data: ProductFormData) => {
    if (!firestore || !auth?.currentUser) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Database connection not found or user not authenticated.',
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
      const b = writeBatch(firestore);
      const productsRef = collection(firestore, 'products');
      const stockMovementsRef = collection(firestore, 'stock_movements');
      
      const productRef = doc(productsRef);
      const productId = productRef.id;
      b.set(productRef, {
        id: productId,
        name: data.name,
        sku: data.sku,
        category: data.category,
        unit: data.unit,
        safetyStock: data.safetyStock,
        stockLevel: data.initialStock,
        imageUrl: `https://picsum.photos/seed/${productId}/400/400`,
        imageHint: data.category.toLowerCase(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (data.initialStock > 0) {
        const stockMovementRef = doc(stockMovementsRef);
        b.set(stockMovementRef, {
          id: stockMovementRef.id,
          productId: productId,
          type: 'incoming',
          quantity: data.initialStock,
          date: serverTimestamp(),
          userId: auth.currentUser!.uid,
          batchId: stockMovementRef.id,
        });
      }

      await b.commit();
      toast({
        title: 'Success',
        description: `Product "${data.name}" has been added.`,
      });
      setOpen(false);
    } catch (error: any) {
      console.error('Failed to save product:', error);
      toast({
        variant: 'destructive',
        title: 'Error saving product',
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
            unit: data.unit,
            // Not updating stockLevel directly from here to prevent inconsistencies.
            // Stock level should only be changed via stock movements.
            updatedAt: serverTimestamp(),
        });
         toast({
            title: 'Success',
            description: `Product "${data.name}" has been updated.`,
        });
        setOpen(false);
      } catch (error: any) {
        console.error('Failed to update product:', error);
        toast({
            variant: 'destructive',
            title: 'Error updating product',
            description: error.message,
        });
      }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[625px]">
        <DialogHeader>
          <DialogTitle>{mode === 'add' ? 'Add New Product' : 'Edit Product'}</DialogTitle>
          <DialogDescription>
            {mode === 'add'
              ? 'Fill in the details below to add a new product to your inventory.'
              : `Editing details for ${product?.name}.`}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Industrial Gearbox" {...field} />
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
                  <FormLabel>Category</FormLabel>
                  <FormControl>
                    <Input placeholder="Machinery Parts" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {mode === 'add' && (
                <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                            <div className="relative">
                            <Textarea
                                placeholder="Product description..."
                                {...field}
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={handleGenerateDescription}
                                disabled={
                                isGenerating ||
                                !form.watch('name') ||
                                !form.watch('category')
                                }
                                className="absolute bottom-2 right-2"
                            >
                                {isGenerating ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                <Sparkles className="mr-2 h-4 w-4" />
                                )}
                                Generate
                            </Button>
                            </div>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
            )}
            
            <div className="grid grid-cols-3 gap-4">
               {mode === 'add' ? (
                <FormField
                  control={form.control}
                  name="initialStock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Initial Stock</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : (
                 <FormItem>
                    <FormLabel>Current Stock</FormLabel>
                    <FormControl>
                      <Input type="number" value={product?.stockLevel} readOnly />
                    </FormControl>
                    <p className="text-xs text-muted-foreground pt-1">Stock is managed via movements.</p>
                  </FormItem>
              )}
              <FormField
                control={form.control}
                name="safetyStock"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Safety Stock</FormLabel>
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
                    <FormLabel>Unit</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., pcs, kg" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {mode === 'add' ? 'Save Product' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
