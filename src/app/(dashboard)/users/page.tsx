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

export default function UsersPage() {
  const firestore = useFirestore();
  const { user: authUser, isUserLoading: isAuthUserLoading } = useUser();

  // First, get all users to find the current user's role.
  const allUsersQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'users') : null),
    [firestore]
  );
  const { data: allUsers, isLoading: areAllUsersLoading } =
    useCollection<User>(allUsersQuery);

  const currentUser = allUsers?.find((u) => u.id === authUser?.uid);
  const isCurrentUserAdmin = currentUser?.role === 'Admin';
  
  // Conditionally fetch users only if the current user is an admin.
  // This prevents non-admins from even attempting to list users, avoiding permission errors.
  const adminUsersQuery = useMemoFirebase(
    () => (firestore && isCurrentUserAdmin ? collection(firestore, 'users') : null),
    [firestore, isCurrentUserAdmin]
  );
  const { data: usersForAdmin, isLoading: isAdminListLoading } = useCollection<User>(adminUsersQuery);
  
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
  
  // Admins will see the user list, potentially with a loading state if the second query is running.
  return (
    <>
      <PageHeader
        title="User Management"
        description="Manage user accounts and their roles in the system."
      />
      {isAdminListLoading ? (
         <Skeleton className="h-[300px] w-full" />
      ) : (
        <UsersClient users={usersForAdmin ?? []} currentUser={currentUser!} />
      )}
    </>
  );
}
