
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import type { FirebaseError } from 'firebase/app';
import { useAuth } from '@/firebase';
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
import { Warehouse, Copy, Eye, EyeOff } from 'lucide-react';
import { users as mockUsers } from '@/lib/data';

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
          for all accounts is: <code className="font-mono bg-muted p-1 rounded">{MOCK_PASSWORD}</code>
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {mockUsers.map((user) => (
          <div key={user.id} className="flex items-center justify-between">
            <div>
              <p className="font-semibold">{user.name}</p>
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
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const seedUsers = async () => {
      if (!auth) return;
      setIsSeeding(true);
      console.log('Starting user seeding...');
      for (const user of mockUsers) {
        try {
          // This is a workaround to check for existence without logging in.
          // In a real app, you might use a server-side function to check.
          // Here, we create if we get a "user not found" error on a dummy sign-in attempt.
          await signInWithEmailAndPassword(auth, user.email, `dummy-password-for-check-${Date.now()}`);
        } catch (error) {
          const firebaseError = error as FirebaseError;
          // Only attempt to create the user if they are truly not found.
          // Other errors (like 'invalid-credential') mean the user exists.
          if (firebaseError.code === 'auth/user-not-found') {
            try {
              await createUserWithEmailAndPassword(auth, user.email, MOCK_PASSWORD);
              console.log(`Successfully created user: ${user.email}`);
            } catch (creationError) {
              const creationFirebaseError = creationError as FirebaseError;
              // This might happen in a race condition, but it's safe to ignore.
              if (creationFirebaseError.code !== 'auth/email-already-in-use') {
                console.error(`Failed to create user ${user.email}:`, creationFirebaseError.message);
              }
            }
          } else if (firebaseError.code !== 'auth/invalid-credential') {
            // Log other unexpected errors during the check.
             console.error(`Error checking user ${user.email}:`, firebaseError.message);
          }
        }
      }
      if (auth.currentUser) {
        await auth.signOut();
      }
      console.log('User seeding complete.');
      setIsSeeding(false);
    };

    if (auth) {
      seedUsers();
    }
  }, [auth]);


  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    if (!auth) {
        toast({
            variant: "destructive",
            title: "Auth not ready",
            description: "Firebase auth is not available, please try again."
        });
        setIsLoading(false);
        return;
    }
    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push('/');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: error.message,
      });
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
            variant: "destructive",
            title: "Auth not ready",
            description: "Firebase auth is not available, please try again."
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

  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-background p-4 gap-8">
       <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="flex justify-center items-center mb-4">
            <Warehouse className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">Welcome to StockPilot</CardTitle>
          <CardDescription>
            {isSeeding ? 'Seeding user accounts...' : 'Enter your credentials to access your account.'}
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-4">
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
            <Button type="submit" className="w-full" disabled={isLoading || isSeeding}>
              {isLoading ? 'Signing In...' : 'Sign In'}
            </Button>
          </CardFooter>
        </form>
      </Card>
      {!isSeeding && <SeededUserAccounts />}
    </main>
  );
}
