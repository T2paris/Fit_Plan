import React, { createContext, useContext, useEffect, useState } from 'react';

import {
  deleteOwnAccount,
  getAuthSession,
  isSupabaseConfigured,
  resetPasswordForEmail,
  signInWithEmail,
  signOutUser,
  signUpWithEmail,
  subscribeAuthState,
} from '@/lib/supabase';
import type { AuthActionResult, AuthUser } from '@/types/auth-sync';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  configured: boolean;
  localMode: boolean;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (email: string, password: string) => Promise<AuthActionResult>;
  resetPassword: (email: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<{ ok: boolean; error?: string }>;
  deleteAccount: () => Promise<{ ok: boolean; error?: string }>;
  enterLocalMode: () => void;
  exitLocalMode: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [configured, setConfigured] = useState<boolean>(() => isSupabaseConfigured());
  const [localMode, setLocalMode] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    (async () => {
      const res = await getAuthSession();
      if (!active) return;
      setConfigured(res.configured);
      setUser(res.user);
      setLoading(false);
    })();

    const unsubscribe = subscribeAuthState((nextUser) => {
      if (!active) return;
      setUser(nextUser);
      if (nextUser) {
        setLocalMode(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string): Promise<AuthActionResult> => {
    const res = await signInWithEmail(email, password);
    if (res.user) {
      setUser(res.user);
      setLocalMode(false);
    }
    return res;
  };

  const signUp = async (email: string, password: string): Promise<AuthActionResult> => {
    const res = await signUpWithEmail(email, password);
    if (res.user) {
      setUser(res.user);
      setLocalMode(false);
    }
    return res;
  };

  const signOut = async (): Promise<{ ok: boolean; error?: string }> => {
    const res = await signOutUser();
    setUser(null);
    setLocalMode(false);
    return res;
  };

  const deleteAccount = async (): Promise<{ ok: boolean; error?: string }> => {
    const res = await deleteOwnAccount();
    if (res.ok) {
      setUser(null);
      setLocalMode(false);
    }
    return res;
  };

  const enterLocalMode = () => setLocalMode(true);
  const exitLocalMode = () => setLocalMode(false);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        configured,
        localMode,
        signIn,
        signUp,
        resetPassword: resetPasswordForEmail,
        signOut,
        deleteAccount,
        enterLocalMode,
        exitLocalMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return ctx;
}
