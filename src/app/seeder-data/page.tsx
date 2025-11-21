'use client';

import { useState } from 'react';
import { useAuth, useFirestore } from '@/firebase';
import {
  createUserWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  writeBatch,
  serverTimestamp,
  getDocs,
  setDoc,
} from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, CheckCircle, AlertTriangle, Database } from 'lucide-react';
import { users as mockUsers, initialProducts } from '@/lib/data';
import { PageHeader } from '@/components/page-header';

type SeedingStatus = 'idle' | 'seeding' | 'success' | 'error';

export default function SeederPage() {
  const [status, setStatus] = useState<SeedingStatus>('idle');
  const [logs, setLogs] = useState<string[]>([]);
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();

  const addLog = (message: string) => {
    console.log(message);
    setLogs((prev) => [...prev, message]);
  };

  const handleSeed = async () => {
    if (!auth || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Firebase Not Ready',
        description: 'Please wait a moment and try again.',
      });
      return;
    }

    setStatus('seeding');
    setLogs([]);

    try {
      addLog('🚀 Starting database seeding...');

      // --- 1. Seed Users ---
      addLog('👤 Seeding users...');
      const usersSnapshot = await getDocs(collection(firestore, 'users'));
      if (usersSnapshot.empty) {
        for (const userData of mockUsers) {
          try {
            const userCredential = await createUserWithEmailAndPassword(
              auth,
              userData.email,
              'password123'
            );
            const newUser = userCredential.user;
            await setDoc(doc(firestore, 'users', newUser.uid), {
              id: newUser.uid,
              email: userData.email,
              firstName: userData.firstName,
              lastName: userData.lastName,
              role: userData.role,
              avatar: `https://i.pravatar.cc/150?u=${newUser.uid}`,
            });
            addLog(`✅ Created user and profile: ${userData.email}`);
            await signOut(auth); // Sign out to create the next user
          } catch (error: any) {
            if (error.code === 'auth/email-already-in-use') {
              addLog(`⏩ User ${userData.email} already exists. Skipping.`);
            } else {
              throw error; // Re-throw other auth errors
            }
          }
        }
        addLog('✔️ User seeding complete.');
      } else {
         addLog('⏩ Users collection is not empty. Skipping user seeding.');
      }


      // --- 2. Seed Products & Stock ---
      addLog('📦 Seeding products and stock...');
      const productsSnapshot = await getDocs(collection(firestore, 'products'));
      if (productsSnapshot.empty) {
        const batch = writeBatch(firestore);

        for (const productData of initialProducts) {
          const productRef = doc(collection(firestore, 'products'));
          const productId = productRef.id;
          const initialStock = Math.floor(Math.random() * 100) + 50; // Start with a good amount

          batch.set(productRef, {
            id: productId,
            name: productData.name,
            sku: productData.sku,
            category: productData.category,
            safetyStock: productData.safetyStock,
            unit: productData.unit,
            stockLevel: initialStock, // Set initial stock level
            imageUrl: `https://picsum.photos/seed/${productId}/400/400`,
            imageHint: productData.category.toLowerCase(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          addLog(`📝 Prepared product: ${productData.name}`);

          // Create initial incoming stock record
          const incomingStockRef = doc(
            collection(firestore, `products/${productId}/incoming_stock`)
          );
          batch.set(incomingStockRef, {
            id: incomingStockRef.id,
            productId: productId,
            quantity: initialStock,
            receivedDate: serverTimestamp(),
            userId: 'system-seed', // Indicates it's a system-generated record
            qrCode: incomingStockRef.id,
          });
          addLog(`  -> Logged initial stock of ${initialStock} units.`);

           // Create a few outgoing stock records for history
           const outgoingQty = Math.floor(initialStock / 4);
            if (outgoingQty > 0) {
                const outgoingStockRef = doc(collection(firestore, `products/${productId}/outgoing_stock`));
                batch.set(outgoingStockRef, {
                    id: outgoingStockRef.id,
                    productId: productId,
                    quantity: outgoingQty,
                    shippedDate: serverTimestamp(),
                    userId: 'system-sale',
                    qrCode: incomingStockRef.id, 
                });

                // Adjust the main product stock level and the batch level
                batch.update(productRef, { stockLevel: initialStock - outgoingQty });
                batch.update(incomingStockRef, { quantity: initialStock - outgoingQty });
                addLog(`  -> Logged historical sale of ${outgoingQty} units.`);
            }

        }

        await batch.commit();
        addLog('✔️ Product and stock seeding complete.');
      } else {
        addLog('⏩ Products collection is not empty. Skipping product seeding.');
      }

      addLog('🎉 Seeding finished successfully!');
      setStatus('success');
      toast({
        title: 'Seeding Complete',
        description: 'Database has been populated with initial data.',
      });
    } catch (error: any) {
      addLog(`❌ An error occurred: ${error.message}`);
      setStatus('error');
      toast({
        variant: 'destructive',
        title: 'Seeding Failed',
        description: error.message,
      });
    } finally {
       if (auth.currentUser) {
           await signOut(auth); // Ensure no user is left signed in
           addLog('🔒 Final sign-out complete.');
       }
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-background p-4">
      <PageHeader
        title="Database Seeder"
        description="Populate your Firestore database with initial data for users and products."
      />
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Seed Initial Data</CardTitle>
          <CardDescription>
            Click the button below to populate the `users`, `products`, and `stock` collections. This process is idempotent and will skip collections that are already populated.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <Button onClick={handleSeed} disabled={status === 'seeding'} size="lg">
            {status === 'seeding' && (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            )}
            {status === 'idle' && <Database className="mr-2 h-5 w-5" />}
            {status === 'success' && <CheckCircle className="mr-2 h-5 w-5" />}
            {status === 'error' && <AlertTriangle className="mr-2 h-5 w-5" />}
            {status === 'seeding' ? 'Seeding Database...' : 'Run Seeder'}
          </Button>
        </CardContent>
        {logs.length > 0 && (
          <CardContent>
            <div className="mt-4 p-4 bg-muted rounded-lg max-h-60 overflow-y-auto">
              <h4 className="font-semibold mb-2">Logs:</h4>
              <div className="font-mono text-xs space-y-1">
                {logs.map((log, index) => (
                  <p key={index}>{log}</p>
                ))}
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    </main>
  );
}
