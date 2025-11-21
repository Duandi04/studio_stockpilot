'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import type { FirebaseError } from 'firebase/app';
import { useAuth, useUser, useFirestore } from '@/firebase';
import {
  doc,
  setDoc,
  writeBatch,
  collection,
  getDocs,
  serverTimestamp,
} from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Warehouse, Copy, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';
import { users as mockUsers, initialProducts } from '@/lib/data';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const MOCK_PASSWORD = 'password123';

function SeededUserAccounts() {
  const { toast } = useToast();

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied!',
      description: `${text} copied to clipboard.`,
    });
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-lg">Test Accounts</CardTitle>
        <CardDescription>
          Use these pre-seeded accounts to test different roles. The password
          for all accounts is:{' '}
          <code className="font-mono bg-muted p-1 rounded">
            {MOCK_PASSWORD}
          </code>
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {mockUsers.map((user) => (
          <div key={user.email} className="flex items-center justify-between">
            <div>
              <p className="font-semibold">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              <p className="text-xs text-muted-foreground">Role: {user.role}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleCopy(user.email)}
              aria-label={`Copy ${user.email}`}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSeeding, setIsSeeding] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const { user, isUserLoading } = useUser();

  // Redirect if user is already logged in
  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  useEffect(() => {
    const seedDatabase = async () => {
      if (!auth || !firestore) return;
      setIsSeeding(true);
      console.log('Starting database seeding...');
      let needsSignOut = false;

      // --- Seed Users ---
      for (const userData of mockUsers) {
        try {
          await signInWithEmailAndPassword(
            auth,
            userData.email,
            `dummy-password-for-check-${Date.now()}`
          );
        } catch (error) {
          const firebaseError = error as FirebaseError;
          if (firebaseError.code === 'auth/user-not-found') {
            try {
              console.log(`Creating auth user: ${userData.email}`);
              const userCredential = await createUserWithEmailAndPassword(
                auth,
                userData.email,
                MOCK_PASSWORD
              );
              const { user: newUser } = userCredential;
              
              console.log(`Creating Firestore doc for user: ${newUser.uid}`);
              await setDoc(doc(firestore, 'users', newUser.uid), {
                id: newUser.uid,
                email: userData.email,
                firstName: userData.firstName,
                lastName: userData.lastName,
                role: userData.role,
                avatar: `https://i.pravatar.cc/150?u=${newUser.uid}`,
              });
              needsSignOut = true;
            } catch (creationError) {
               console.error(`Failed to create user ${userData.email}:`, creationError);
            }
          }
        }
      }
      
      // --- Seed Products ---
      const productsRef = collection(firestore, "products");
      const productsSnap = await getDocs(productsRef);
      if (productsSnap.empty) {
        console.log("Products collection is empty. Seeding...");
        const batch = writeBatch(firestore);
        
        for (const productData of initialProducts) {
          const productRef = doc(productsRef);
          const productId = productRef.id;
          const initialStock = Math.floor(Math.random() * 100) + 20; // Random stock between 20-120

          // 1. Create Product
          batch.set(productRef, {
            id: productId,
            ...productData,
            stockLevel: initialStock,
            imageUrl: `https://picsum.photos/seed/${productId}/400/400`,
            imageHint: productData.category.toLowerCase(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          // 2. Create Initial Incoming Stock Record
          const incomingStockRef = doc(collection(firestore, `products/${productId}/incoming_stock`));
          batch.set(incomingStockRef, {
            id: incomingStockRef.id,
            productId: productId,
            quantity: initialStock,
            receivedDate: serverTimestamp(),
            userId: 'system-seed', // Use a generic ID for seeded data
            qrCode: incomingStockRef.id,
          });
        }
        await batch.commit();
        console.log("Finished seeding products and initial stock.");
      } else {
        console.log("Products collection already contains data. Skipping seed.");
      }

      if (needsSignOut && auth.currentUser) {
        await auth.signOut();
        console.log('Finished seeding, signing out...');
      }
      console.log('Database seeding process complete.');
      setIsSeeding(false);
    };

    if (auth && firestore) {
        seedDatabase();
    }
  }, [auth, firestore]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    if (!auth) {
      toast({
        variant: 'destructive',
        title: 'Auth not ready',
        description: 'Firebase auth is not available, please try again.',
      });
      setIsLoading(false);
      return;
    }
    try {
      await signInWithEmailAndPassword(auth, email, password);
      // The useEffect hook will handle redirection once the user state is updated.
    } catch (error: any) {
      const firebaseError = error as FirebaseError;
      if (
        firebaseError.code === 'auth/invalid-credential' ||
        firebaseError.code === 'auth/user-not-found' ||
        firebaseError.code === 'auth/wrong-password'
      ) {
        setError('Invalid email or password. Please try again.');
      } else {
        setError('An unexpected error occurred. Please try again.');
        console.error('Login Error:', firebaseError);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      toast({
        variant: 'destructive',
        title: 'Email Required',
        description: 'Please enter your email to reset your password.',
      });
      return;
    }
    if (!auth) {
      toast({
        variant: 'destructive',
        title: 'Auth not ready',
        description: 'Firebase auth is not available, please try again.',
      });
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      toast({
        title: 'Password Reset Email Sent',
        description: 'Check your inbox for password reset instructions.',
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message,
      });
    }
  };

  if (isUserLoading || user) {
    // Show a loading screen or skeleton while checking auth state or redirecting
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Warehouse className="w-12 h-12 animate-pulse text-primary" />
      </div>
    );
  }

  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-background p-4 gap-8">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="flex justify-center items-center mb-4">
            <Warehouse className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">Welcome to StockPilot</CardTitle>
          <CardDescription>
            {isSeeding
              ? 'Seeding database...'
              : 'Enter your credentials to access your account.'}
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Login Failed</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Button
                  type="button"
                  variant="link"
                  className="px-0 h-auto text-xs"
                  onClick={handleForgotPassword}
                >
                  Forgot password?
                </Button>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute inset-y-0 right-0 h-full w-10 text-muted-foreground"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                  <span className="sr-only">
                    {showPassword ? 'Hide password' : 'Show password'}
                  </span>
                </Button>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button
              type="submit"
              className="w-full"
              disabled={isLoading || isSeeding}
            >
              {isLoading || isSeeding ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              {isLoading
                ? 'Signing In...'
                : isSeeding
                ? 'Please wait...'
                : 'Sign In'}
            </Button>
          </CardFooter>
        </form>
      </Card>
      {!isSeeding && <SeededUserAccounts />}
    </main>
  );
}
