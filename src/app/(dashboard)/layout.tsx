
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { User } from '@/lib/types';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Skeleton } from '@/components/ui/skeleton';
import { useSessionTimeout } from '@/hooks/use-session-timeout';
import React from 'react';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user: authUser, isUserLoading: isAuthUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  useSessionTimeout();

  const currentUserDocRef = useMemoFirebase(
    () => (firestore && authUser?.uid ? doc(firestore, 'users', authUser.uid) : null),
    [firestore, authUser]
  );
  const { data: currentUser, isLoading: isCurrentUserLoading } = useDoc<User>(currentUserDocRef);
  
  const isLoading = isAuthUserLoading || isCurrentUserLoading;

  useEffect(() => {
    // Redirect to login if auth check is done and there's no authenticated user.
    if (!isAuthUserLoading && !authUser) {
      router.push('/login');
    }
  }, [authUser, isAuthUserLoading, router]);

  // This check handles the case where a user is authenticated but their document
  // in Firestore might be missing.
  useEffect(() => {
    if (!isLoading && authUser && !currentUser) {
       console.warn(`User ${authUser.uid} is authenticated, but no user document was found.`);
       // Optional: You could sign them out here or show a specific error page.
       // For now, we allow them to stay, but dashboard components will be limited.
    }
  }, [isLoading, authUser, currentUser, router]);

  if (isLoading || !authUser) {
    return (
      <div className="flex h-screen w-full">
        <div className="hidden md:flex flex-col w-64 border-r p-4 gap-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
        </div>
        <div className="flex-1 flex flex-col">
            <div className="h-14 border-b flex items-center px-6 justify-end">
                 <Skeleton className="h-8 w-8 rounded-full" />
            </div>
            <main className="flex-1 p-6">
                <Skeleton className="h-10 w-64 mb-6" />
                <Skeleton className="h-48 w-full" />
            </main>
        </div>
      </div>
    );
  }
  
  // Pass the loaded currentUser down to the children pages
  const childrenWithProps = React.Children.map(children, child => {
    if (React.isValidElement(child)) {
      return React.cloneElement(child, { currentUser } as { currentUser: User | null });
    }
    return child;
  });

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <Header currentUser={currentUser} />
        <main className="flex-1 p-4 sm:p-6">{childrenWithProps}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
