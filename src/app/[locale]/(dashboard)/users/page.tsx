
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
import { useTranslations } from 'next-intl';

export default function UsersPage() {
  const t = useTranslations("UsersPage");
  const { currentUser } = useContext(UserContext);
  const firestore = useFirestore();
  
  const isCurrentUserAdmin = currentUser?.role === 'Admin';

  const allUsersQuery = useMemoFirebase(
    () => (firestore && isCurrentUserAdmin ? collection(firestore, 'users') : null),
    [firestore, isCurrentUserAdmin]
  );
  const { data: allUsers, isLoading: areAllUsersLoading } =
    useCollection<User>(allUsersQuery);

  if (!currentUser || (isCurrentUserAdmin && areAllUsersLoading)) {
     return (
        <>
            <PageHeader
            title={t('title')}
            description={t('description')}
            />
            <Skeleton className="h-[400px] w-full" />
        </>
     )
  }


  if (!isCurrentUserAdmin) {
    return (
      <>
        <PageHeader
          title={t('title')}
          description={t('description')}
        />
        <Alert variant="destructive" className="max-w-md mx-auto">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>{t('access_denied_title')}</AlertTitle>
          <AlertDescription>
            {t('access_denied_desc')}
          </AlertDescription>
        </Alert>
      </>
    );
  }
  
  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
      />
      <UsersClient users={allUsers ?? []} currentUser={currentUser!} />
    </>
  );
}
