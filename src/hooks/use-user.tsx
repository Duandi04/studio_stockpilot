"use client";

import React, { createContext, useContext, useState, useMemo } from "react";
import type { User } from "@/lib/types";
import { users } from "@/lib/data";

type UserContextType = {
  user: User;
  setUser: (user: User) => void;
  users: User[];
};

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User>(users[0]);

  const contextValue = useMemo(
    () => ({
      user: currentUser,
      setUser: setCurrentUser,
      users: users,
    }),
    [currentUser]
  );

  return (
    <UserContext.Provider value={contextValue}>{children}</UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}
