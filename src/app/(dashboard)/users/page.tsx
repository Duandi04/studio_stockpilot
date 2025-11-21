'use client';
import { PageHeader } from '@/components/page-header';
import { UsersClient } from './users-client';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  useUser,
} from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import type { User } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ShieldAlert, Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function UsersPage() {
  const firestore = useFirestore();
  const { user: authUser, isUserLoading: isAuthUserLoading } = useUser();

  const usersQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'users') : null),
    [firestore]
  );
  const { data: users, isLoading: areUsersLoading } = useCollection<User>(
    usersQuery
  );

  const currentUser = users?.find((u) => u.id === authUser?.uid);
  const isLoading = isAuthUserLoading || areUsersLoading;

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

  if (currentUser?.role !== 'Admin') {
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

  return (
    <>
      <PageHeader
        title="User Management"
        description="Manage user accounts and their roles in the system."
      />
      <UsersClient users={users ?? []} currentUser={currentUser} />
    </>
  );
}
