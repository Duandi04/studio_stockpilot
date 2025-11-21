
'use client';
import { PageHeader } from '@/components/page-header';
import { UsersClient } from './users-client';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
} from '@/firebase';
import { collection } from 'firebase/firestore';
import type { User } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ShieldAlert } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface UsersPageProps {
  currentUser: User | null;
}

export default function UsersPage({ currentUser }: UsersPageProps) {
  const firestore = useFirestore();
  const isCurrentUserAdmin = currentUser?.role === 'Admin';

  // Fetch all users ONLY if the current user is an admin.
  const allUsersQuery = useMemoFirebase(
    () => (firestore && isCurrentUserAdmin ? collection(firestore, 'users') : null),
    [firestore, isCurrentUserAdmin]
  );
  const { data: allUsers, isLoading: areAllUsersLoading } =
    useCollection<User>(allUsersQuery);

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
  
  // Admins will see the user list.
  return (
    <>
      <PageHeader
        title="User Management"
        description="Manage user accounts and their roles in the system."
      />
      {areAllUsersLoading ? (
        <>
           <div className="flex justify-end mb-4">
            <Skeleton className="h-8 w-24" />
          </div>
          <Skeleton className="h-[300px] w-full" />
        </>
      ) : (
        <UsersClient users={allUsers ?? []} currentUser={currentUser!} />
      )}
    </>
  );
}
