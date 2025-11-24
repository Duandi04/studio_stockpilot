
'use client';

import { useState, useEffect } from 'react';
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
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Product } from '@/lib/types';
import Image from 'next/image';

const productSchema = z.object({
  name: z.string().min(1, 'Product name is required.'),
  sku: z.string().min(1, 'SKU is required.'),
  category: z.string().min(1, 'Category is required.'),
  safetyStock: z.coerce.number().min(0).default(5),
  unit: z.string().min(1, 'Unit is required.'),
});

type ProductFormData = z.infer<typeof productSchema>;

interface ProductFormProps {
  mode?: 'add' | 'edit';
  product?: Product & { stockLevel?: number };
  children: React.ReactNode;
}

export function ProductForm({
  mode = 'add',
  product,
  children,
}: ProductFormProps) {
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
          name: product.name,
          sku: product.sku,
          category: product.category,
          safetyStock: product.safetyStock,
          unit: product.unit,
        });
      } else {
        form.reset({
          name: '',
          sku: '',
          category: '',
          safetyStock: 5,
          unit: 'pcs',
        });
      }
    }
  }, [open, mode, product, form]);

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
      const productId = doc(collection(firestore, 'products')).id;
      const productRef = doc(firestore, 'products', productId);
      
      await setDoc(productRef, {
        id: productId,
        name: data.name,
        sku: data.sku,
        category: data.category,
        unit: data.unit,
        safetyStock: data.safetyStock,
        imageUrl: `https://picsum.photos/seed/${productId}/400/400`,
        imageHint: data.category.toLowerCase().split(' ')[0] || 'product',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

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

  const placeholderImageUrl = mode === 'edit' && product 
    ? product.imageUrl 
    : `https://picsum.photos/seed/${form.watch('sku') || 'new'}/400/400`;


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
            <div className="flex gap-6 items-start">
                 <div className="flex flex-col items-center gap-2">
                    <FormLabel>Image</FormLabel>
                    <div className="w-32 h-32 border rounded-md flex items-center justify-center bg-muted overflow-hidden">
                        <Image src={placeholderImageUrl} alt="Product placeholder" width={128} height={128} className="object-cover w-full h-full" />
                    </div>
                    <p className="text-xs text-muted-foreground text-center">A placeholder image will be used.</p>
                </div>
                <div className="flex-1 space-y-4">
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
                </div>
            </div>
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
            
            <div className="grid grid-cols-2 gap-4">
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
