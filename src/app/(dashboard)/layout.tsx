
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

  // This is the critical loading state check. We wait for BOTH auth and the user's Firestore doc to load.
  // If we are done loading auth but the Firestore doc is still loading, we continue to show the skeleton.
  const isStillLoading = isAuthUserLoading || (authUser && isCurrentUserLoading);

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

  // If loading is finished, but we still don't have an authUser, redirect.
  // This handles the logout case.
  if (!authUser) {
      // The useEffect above will handle the redirection.
      // Returning a loader here prevents a flash of content.
      return (
         <div className="flex h-screen w-full items-center justify-center">
            <Skeleton className="h-32 w-full max-w-md" />
         </div>
      )
  }
  
  // If authUser exists but the Firestore document doesn't, it's a valid state,
  // but currentUser will be null. Components should handle this gracefully.

  // Pass the fully loaded currentUser down to all children pages.
  const childrenWithProps = React.Children.map(children, child => {
    if (React.isValidElement(child)) {
      // Clone the element and add the currentUser prop.
      // The 'as any' is a safe cast here because we are controlling the props.
      return React.cloneElement(child, { currentUser } as any);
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
