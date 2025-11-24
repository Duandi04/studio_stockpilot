
'use client';

import { PageHeader } from '@/components/page-header';
import { ProductForm } from './product-form';
import { ProductsClient } from './products-client';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
} from '@/firebase';
import { collection } from 'firebase/firestore';
import type { Product } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function ProductsPage() {
  const t = useTranslations("ProductsPage");
  const firestore = useFirestore();

  const productsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'products') : null),
    [firestore]
  );
  const { data: products, isLoading: productsLoading } =
    useCollection<Product>(productsQuery);

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
      >
        <ProductForm mode="add">
           <Button size="sm" className="h-8 gap-1">
              <PlusCircle className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                {t('new_product_button')}
              </span>
            </Button>
        </ProductForm>
      </PageHeader>
       {productsLoading ? (
        <Skeleton className="h-[400px] w-full" />
      ) : (
        <ProductsClient products={products ?? []} />
      )}
    </>
  );
}
