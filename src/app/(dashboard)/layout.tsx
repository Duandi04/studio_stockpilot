
'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { User } from '@/lib/types';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Skeleton } from '@/components/ui/skeleton';
import { useSessionTimeout } from '@/hooks/use-session-timeout';
import { UserProvider } from '@/context/user-context';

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

  useEffect(() => {
    // Redirect to login if auth check is done and there's no authenticated user.
    if (!isAuthUserLoading && !authUser) {
      router.push('/login');
    }
  }, [authUser, isAuthUserLoading, router]);

  const isStillLoading = isAuthUserLoading || isCurrentUserLoading;

  if (isStillLoading) {
    return (
      <div className="flex h-screen w-full">
        <div className="hidden md:flex flex-col w-64 border-r p-4 gap-4 bg-sidebar">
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

  // At this point, authUser is loaded. If it's null, the useEffect will redirect.
  // If it's present but the currentUser doc doesn't exist/is loading, we might show a specific error
  // or wait. For now, we redirect if there's no authUser, and if there is, we assume
  // currentUser will eventually load or is null (which child components should handle).
  if (!authUser) {
      // This is a fallback case while redirection is in progress.
      return null;
  }
  
  if (!currentUser) {
      // This can happen if the user is authenticated but their user document is missing in Firestore.
      // Or it could be a brief moment before the document is fetched.
      // We'll show the skeleton to prevent child components from breaking.
     return (
      <div className="flex h-screen w-full">
        <div className="hidden md:flex flex-col w-64 border-r p-4 gap-4 bg-sidebar">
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

  return (
    <UserProvider value={{ currentUser }}>
        <SidebarProvider>
        <AppSidebar currentUser={currentUser} />
        <SidebarInset>
            <Header currentUser={currentUser} />
            <main className="flex-1 p-4 sm:p-6">{children}</main>
        </SidebarInset>
        </SidebarProvider>
    </UserProvider>
  );
}
