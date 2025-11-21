'use client';
import { PageHeader } from '@/components/page-header';
import { UsersClient } from './users-client';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  useUser,
} from '@/firebase';
import { collection } from 'firebase/firestore';
import type { User } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ShieldAlert } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useMemo } from 'react';

export default function UsersPage() {
  const firestore = useFirestore();
  const { user: authUser, isUserLoading: isAuthUserLoading } = useUser();

  // This query will be used to get the current user's profile to check their role.
  // It fetches a single document, which is allowed by the security rules.
  const allUsersQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'users') : null),
    [firestore]
  );
  const { data: allUsers, isLoading: areAllUsersLoading } =
    useCollection<User>(allUsersQuery);

  const currentUser = useMemo(() => allUsers?.find((u) => u.id === authUser?.uid), [allUsers, authUser]);
  const isCurrentUserAdmin = currentUser?.role === 'Admin';
  
  const isLoading = isAuthUserLoading || areAllUsersLoading;

  if (isLoading) {
    return (
      <>
        <PageHeader
          title="User Management"
          description="Manage user accounts and their roles in the system."
        />
        <div className="flex justify-end mb-4">
          <Skeleton className="h-8 w-24" />
        </div>
        <Skeleton className="h-[300px] w-full" />
      </>
    );
  }

  if (!isCurrentUserAdmin) {
    return (
      <>
        <PageHeader
          title="User Management"
          description="Manage user accounts and their roles in the system."
        />
        <Alert variant="destructive" className="max-w-md mx-auto">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            You do not have permission to view this page. Please contact an
            administrator.
          </AlertDescription>
        </Alert>
      </>
    );
  }
  
  // Admins will see the user list. The `allUsers` data is already loaded.
  return (
    <>
      <PageHeader
        title="User Management"
        description="Manage user accounts and their roles in the system."
      />
      <UsersClient users={allUsers ?? []} currentUser={currentUser!} />
    </>
  );
}
