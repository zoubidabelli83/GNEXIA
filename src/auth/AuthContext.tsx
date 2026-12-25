import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  logOut,
  mapFirebaseAuthError,
  signInWithEmail,
  signInWithGoogle,
} from '../lib/firebase.ts';
import { authenticatedRequest } from '../lib/apiClient.ts';
import type { ApiSuccessResponse, UserProfile } from '../types/index.ts';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  authError: string | null;
  signIn: () => Promise<boolean>;
  signInEmail: (email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setProfileDirect: (profile: UserProfile) => void;
  reloadFirebaseUser: () => Promise<boolean>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncProfile = useCallback(async () => {
    try {
      const response = await authenticatedRequest<ApiSuccessResponse<UserProfile>>('/auth/me');
      setProfile(response.data);
      setAuthError(null);
    } catch (error) {
      console.error('Failed to synchronize user profile:', error);
      setProfile(null);
      setAuthError(error instanceof Error ? error.message : 'Unable to load account profile.');
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await syncProfile();
      } else {
        setProfile(null);
        setAuthError(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [syncProfile]);

  const signIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
      return true;
    } catch (error) {
      console.error('Google sign-in failed:', error);
      setAuthError(mapFirebaseAuthError(error));
      return false;
    }
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmail(email, password);
      return true;
    } catch (error) {
      console.error('Email sign-in failed:', error);
      setAuthError(mapFirebaseAuthError(error));
      return false;
    }
  }, []);

  const reloadFirebaseUser = useCallback(async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    setFirebaseUser(auth.currentUser);
    await syncProfile();
    return auth.currentUser.emailVerified;
  }, [syncProfile]);

  const signOut = useCallback(async () => {
    setAuthError(null);
    try {
      await logOut();
      setProfile(null);
    } catch (error) {
      console.error('Sign-out failed:', error);
      setAuthError(mapFirebaseAuthError(error));
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      profile,
      loading,
      authError,
      signIn,
      signInEmail,
      signOut,
      refreshProfile: syncProfile,
      setProfileDirect: setProfile,
      reloadFirebaseUser,
      clearAuthError: () => setAuthError(null),
    }),
    [
      firebaseUser,
      profile,
      loading,
      authError,
      signIn,
      signInEmail,
      signOut,
      syncProfile,
      reloadFirebaseUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
