
'use client';

import { createContext, type ReactNode } from 'react';
import type { User } from '@/lib/types';

interface UserContextValue {
  currentUser: User | null;
}

export const UserContext = createContext<UserContextValue>({
  currentUser: null,
});

export const UserProvider = ({
  children,
  value,
}: {
  children: ReactNode;
  value: UserContextValue;
}) => {
  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};
