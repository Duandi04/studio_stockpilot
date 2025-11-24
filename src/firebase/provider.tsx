
'use client';

import React, { createContext, useContext, ReactNode, useMemo, useState, useEffect, type DependencyList } from 'react';
import { FirebaseApp } from 'firebase/app';
import { Firestore } from 'firebase/firestore';
import { Auth, User, onAuthStateChanged } from 'firebase/auth';
import { FirebaseStorage } from 'firebase/storage';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';
import { initializeFirebase } from '@/firebase';

// Combined state for the Firebase context
export interface FirebaseContextState {
  firebaseApp: FirebaseApp | null;
  firestore: Firestore | null;
  auth: Auth | null;
  storage: FirebaseStorage | null;
  user: User | null;
  isUserLoading: boolean;
  userError: Error | null;
}

// React Context
export const FirebaseContext = createContext<FirebaseContextState | undefined>(undefined);

interface FirebaseProviderProps {
  children: ReactNode;
}

interface FirebaseServices {
  firebaseApp: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
  storage: FirebaseStorage;
}

/**
 * Manages and provides Firebase services and user authentication state.
 * It initializes Firebase on the client and waits until initialization is complete
 * before rendering its children. This prevents race conditions where hooks
 * might be called before Firebase services are ready.
 */
export const FirebaseProvider: React.FC<FirebaseProviderProps> = ({ children }) => {
  const [services, setServices] = useState<FirebaseServices | null>(null);
  const [userAuthState, setUserAuthState] = useState<{
    user: User | null;
    isUserLoading: boolean;
    userError: Error | null;
  }>({
    user: null,
    isUserLoading: true,
    userError: null,
  });

  // Effect to initialize Firebase services on the client side.
  useEffect(() => {
    // This runs only once on mount.
    const firebaseServices = initializeFirebase();
    setServices(firebaseServices);
  }, []);

  // Effect to subscribe to Firebase auth state changes.
  useEffect(() => {
    // Only run if the auth service has been initialized.
    if (!services?.auth) {
      setUserAuthState({ user: null, isUserLoading: false, userError: null });
      return;
    }

    const unsubscribe = onAuthStateChanged(
      services.auth,
      (firebaseUser) => {
        setUserAuthState({ user: firebaseUser, isUserLoading: false, userError: null });
      },
      (error) => {
        console.error("FirebaseProvider: onAuthStateChanged error:", error);
        setUserAuthState({ user: null, isUserLoading: false, userError: error });
      }
    );
    
    // Cleanup subscription on unmount.
    return () => unsubscribe();
  }, [services?.auth]); // Dependency on the auth service instance.

  const contextValue = useMemo((): FirebaseContextState => ({
    firebaseApp: services?.firebaseApp ?? null,
    firestore: services?.firestore ?? null,
    auth: services?.auth ?? null,
    storage: services?.storage ?? null,
    user: userAuthState.user,
    isUserLoading: userAuthState.isUserLoading || !services, // Also loading if services are not ready.
    userError: userAuthState.userError,
  }), [services, userAuthState]);

  // Do not render children until Firebase services are initialized.
  // This is the crucial step to prevent race conditions.
  if (!services) {
    return null; // Or a full-page loader
  }

  return (
    <FirebaseContext.Provider value={contextValue}>
      <FirebaseErrorListener />
      {children}
    </FirebaseContext.Provider>
  );
};


// --- Hooks ---

function useFirebaseContext() {
    const context = useContext(FirebaseContext);
    if (context === undefined) {
        throw new Error('useFirebase hook must be used within a FirebaseProvider.');
    }
    return context;
}

export const useAuth = (): Auth => {
  const { auth } = useFirebaseContext();
  if (!auth) {
    throw new Error('useAuth must be used within a FirebaseProvider and after services are initialized.');
  }
  return auth;
};

export const useFirestore = (): Firestore => {
  const { firestore } = useFirebaseContext();
  if (!firestore) {
    throw new Error('useFirestore must be used within a FirebaseProvider and after services are initialized.');
  }
  return firestore;
};

export const useStorage = (): FirebaseStorage => {
    const { storage } = useFirebaseContext();
    if (!storage) {
        throw new Error('useStorage must be used within a FirebaseProvider and after services are initialized.');
    }
    return storage;
}

export const useFirebaseApp = (): FirebaseApp => {
  const { firebaseApp } = useFirebaseContext();
  if (!firebaseApp) {
    throw new Error('useFirebaseApp must be used within a FirebaseProvider and after services are initialized.');
  }
  return firebaseApp;
};

export const useUser = () => {
  const { user, isUserLoading, userError } = useFirebaseContext();
  return { user, isUserLoading, userError };
};

type MemoFirebase <T> = T & {__memo?: boolean};

export function useMemoFirebase<T>(factory: () => T, deps: DependencyList): T | (MemoFirebase<T>) {
  const memoized = useMemo(factory, deps);
  
  if(typeof memoized !== 'object' || memoized === null) return memoized;
  (memoized as MemoFirebase<T>).__memo = true;
  
  return memoized;
}
