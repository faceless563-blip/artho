import React, { createContext, useContext, useEffect, useState } from "react";
import { User, onAuthStateChanged } from "firebase/auth";
import { auth, signInWithGooglePopup, signOutFirebase } from "../firebase";

export interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signOutAccount: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function formatAuthErrorMessage(err: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    const code = String((err as { code?: unknown }).code);
    if (code === "auth/popup-closed-by-user") {
      return "Sign-in window was closed before completing Google login.";
    }
    if (code === "auth/popup-blocked") {
      return "Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.";
    }
    if (code === "auth/network-request-failed") {
      return "Network connection failed. Check your internet connection and retry.";
    }
    if (code === "auth/unauthorized-domain") {
      return "This domain is not authorized for Google Sign-In in Firebase Console.";
    }
  }
  return err instanceof Error ? err.message : "Could not complete Google Sign-In.";
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async (): Promise<User | null> => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const signedInUser = await signInWithGooglePopup();
      return signedInUser;
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err));
      return null;
    } finally {
      setSigningIn(false);
    }
  };

  const signOutAccount = async (): Promise<void> => {
    setAuthError(null);
    try {
      await signOutFirebase();
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err));
    }
  };

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        authError,
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        signOutAccount,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error("useFirebase must be used within FirebaseProvider");
  }
  return ctx;
}
