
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
  Timestamp,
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

// Helper function to add days to a date
function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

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
    let totalMovements = 0;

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
            });
            addLog(`✅ Created user: ${userData.email}`);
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


      // --- 2. Seed Products & Rich Stock History ---
      addLog(`📦 Seeding ${initialProducts.length} products and ~100 historical stock movements...`);
      const productsSnapshot = await getDocs(collection(firestore, 'products'));
      if (productsSnapshot.empty) {
        const batch = writeBatch(firestore);
        const stockMovementsRef = collection(firestore, 'stock_movements');
        const productsRef = collection(firestore, 'products');

        const now = new Date();
        const historyDays = 180; // Generate data for the last 180 days

        for (const productData of initialProducts) {
          const productRef = doc(productsRef);
          const productId = productRef.id;
          
          // Create Product
          batch.set(productRef, {
            id: productId,
            ...productData,
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
          });
          
          const numIncomingBatches = Math.floor(Math.random() * 3) + 2; // 2 to 4 incoming batches per product

          for (let i = 0; i < numIncomingBatches; i++) {
              const incomingQty = Math.floor(Math.random() * 80) + 20; // 20 to 100 units
              const dayOffset = Math.floor(Math.random() * historyDays);
              const transactionDate = addDays(now, -dayOffset);
              const productionDate = addDays(transactionDate, -(Math.floor(Math.random() * 30) + 30)); // Prod 30-60 days before received
              const expiryDate = addDays(productionDate, 365); // Expires in 1 year

              const incomingStockRef = doc(stockMovementsRef);
              const batchId = incomingStockRef.id;
              
              batch.set(incomingStockRef, {
                  id: incomingStockRef.id,
                  productId: productId,
                  type: 'incoming',
                  quantity: incomingQty,
                  date: Timestamp.fromDate(transactionDate),
                  userId: 'system-seed',
                  batchId: batchId, 
                  productionDate: Timestamp.fromDate(productionDate),
                  expiryDate: Timestamp.fromDate(expiryDate),
              });
              totalMovements++;
              
              let remainingQty = incomingQty;
              const numOutgoingTransactions = Math.floor(Math.random() * 5) + 2; // 2-6 sales per batch

              for (let k = 0; k < numOutgoingTransactions; k++) {
                  if (remainingQty <= 0) break;
                  const outgoingQty = Math.min(remainingQty, Math.floor(Math.random() * (remainingQty / 2 + 1)) + 1);
                  remainingQty -= outgoingQty;
                  
                  const saleDayOffset = Math.floor(Math.random() * dayOffset); // Sale happens after receiving
                  const outgoingDate = addDays(now, -saleDayOffset);
                  
                  if (outgoingDate > now) continue;

                  const outgoingStockRef = doc(stockMovementsRef);
                  batch.set(outgoingStockRef, {
                      id: outgoingStockRef.id,
                      productId: productId,
                      type: 'outgoing',
                      quantity: outgoingQty,
                      date: Timestamp.fromDate(outgoingDate),
                      userId: 'system-sale',
                      batchId: batchId,
                  });
                  totalMovements++;
              }
          }
        }

        await batch.commit();
        addLog(`✔️ Product and stock movement seeding complete. Total movements created: ${totalMovements}`);
      } else {
        addLog('⏩ Products collection is not empty. Skipping product seeding.');
      }

      addLog('🎉 Seeding finished successfully!');
      setStatus('success');
      toast({
        title: 'Seeding Complete',
        description: 'Database has been populated with rich historical data.',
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
        description="Populate your Firestore database with rich historical data for users, products, and transactions."
      />
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Seed Historical Data</CardTitle>
          <CardDescription>
            Click the button below to populate your collections. This will generate several months of stock history to make forecasting more effective. The process is idempotent and will skip collections that are already populated.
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
