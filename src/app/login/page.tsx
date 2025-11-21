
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
import { Warehouse, Copy } from 'lucide-react';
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
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const seedUsers = async () => {
      setIsSeeding(true);
      console.log('Starting user seeding...');
      for (const user of mockUsers) {
        try {
          // Try to sign in to check if user exists
          await signInWithEmailAndPassword(auth, user.email, MOCK_PASSWORD);
           console.log(`User ${user.email} already exists.`);
        } catch (error) {
          const firebaseError = error as FirebaseError;
          if (firebaseError.code === 'auth/user-not-found' || firebaseError.code === 'auth/invalid-credential') {
            // User does not exist, so create them
            try {
              await createUserWithEmailAndPassword(auth, user.email, MOCK_PASSWORD);
              console.log(`Successfully created user: ${user.email}`);
            } catch (creationError) {
              const creationFirebaseError = creationError as FirebaseError;
              console.error(`Failed to create user ${user.email}:`, creationFirebaseError.message);
            }
          } else {
             // Another error occurred during sign-in check
             console.error(`Error checking user ${user.email}:`, firebaseError.message);
          }
        }
      }
      // Sign out any user that might have been logged in during the check
      if (auth.currentUser) {
        await auth.signOut();
      }
      console.log('User seeding complete.');
      setIsSeeding(false);
    };

    seedUsers();
  }, [auth]);


  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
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
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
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
