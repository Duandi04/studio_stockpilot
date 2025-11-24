
'use client';

import { useState, useEffect, useRef } from 'react';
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
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useAuth, useFirestore, useStorage } from '@/firebase';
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
import { Loader2, Upload } from 'lucide-react';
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
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const firestore = useFirestore();
  const storage = useStorage();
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
        setImagePreview(product.imageUrl);
      } else {
        form.reset({
          name: '',
          sku: '',
          category: '',
          safetyStock: 5,
          unit: 'pcs',
        });
        setImagePreview(null);
      }
      setImageFile(null);
    }
  }, [open, mode, product, form]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const uploadImage = async (productId: string, file: File): Promise<string> => {
    const storageRef = ref(storage, `products/${productId}/${file.name}`);
    await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(storageRef);
    return downloadURL;
  }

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
    
    let imageUrl = product?.imageUrl || `https://picsum.photos/seed/${product?.id || 'new'}/400/400`;
    
    const productId = product?.id || doc(collection(firestore, 'products')).id;

    if (imageFile) {
        try {
            imageUrl = await uploadImage(productId, imageFile);
        } catch (error: any) {
             toast({
                variant: 'destructive',
                title: 'Image Upload Failed',
                description: error.message,
            });
            setIsSubmitting(false);
            return;
        }
    }


    if (mode === 'add') {
      await handleAddProduct(data, imageUrl, productId);
    } else {
      await handleEditProduct(data, imageUrl);
    }
    
    setIsSubmitting(false);
  };

  const handleAddProduct = async (data: ProductFormData, imageUrl: string, productId: string) => {
     try {
      const b = writeBatch(firestore);
      const productRef = doc(firestore, 'products', productId);
      
      b.set(productRef, {
        id: productId,
        name: data.name,
        sku: data.sku,
        category: data.category,
        unit: data.unit,
        safetyStock: data.safetyStock,
        imageUrl,
        imageHint: data.category.toLowerCase().split(' ')[0] || 'product',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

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

  const handleEditProduct = async (data: ProductFormData, imageUrl: string) => {
      if (!product) return;
      try {
        const productRef = doc(firestore, 'products', product.id);
        await updateDoc(productRef, {
            name: data.name,
            sku: data.sku,
            category: data.category,
            safetyStock: data.safetyStock,
            unit: data.unit,
            imageUrl,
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
            <div className="flex gap-6 items-start">
                 <div className="flex flex-col items-center gap-2">
                    <FormLabel>Image</FormLabel>
                    <div className="w-32 h-32 border rounded-md flex items-center justify-center bg-muted overflow-hidden">
                        {imagePreview ? (
                            <Image src={imagePreview} alt="Product preview" width={128} height={128} className="object-cover w-full h-full" />
                        ) : (
                            <span className="text-xs text-muted-foreground text-center p-2">No Image</span>
                        )}
                    </div>
                    <Input 
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        onChange={handleImageChange}
                        accept="image/png, image/jpeg"
                    />
                    <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                        <Upload className="mr-2 h-4 w-4" />
                        Upload
                    </Button>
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
