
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
import { useContext } from 'react';
import { UserContext } from '@/context/user-context';


export default function UsersPage() {
  const { currentUser } = useContext(UserContext);
  const firestore = useFirestore();
  const isCurrentUserAdmin = currentUser?.role === 'Admin';

  const allUsersQuery = useMemoFirebase(
    () => (firestore && currentUser && isCurrentUserAdmin ? collection(firestore, 'users') : null),
    [firestore, currentUser, isCurrentUserAdmin]
  );
  const { data: allUsers, isLoading: areAllUsersLoading } =
    useCollection<User>(allUsersQuery);

  if (!currentUser) {
      return (
         <>
            <PageHeader
                title="User Management"
                description="Manage user accounts and their roles in the system."
            />
            <Skeleton className="h-[400px] w-full" />
        </>
      )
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
        <UsersClient users={allUsers ?? []} currentUser={currentUser} />
      )}
    </>
  );
}
