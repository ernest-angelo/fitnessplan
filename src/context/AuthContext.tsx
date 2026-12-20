import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { ensureProfileExists, fetchProfileById } from '@/services/profile';
import type { Profile } from '@/types/db';
import type { Session, User } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<Profile | null>;
  signOut: () => Promise<{ error: string | null }>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfileForUser = useCallback(async (user: User | null): Promise<Profile | null> => {
    if (!user || !isSupabaseConfigured) {
      setProfile(null);
      return null;
    }

    const res = await fetchProfileById(user.id);
    if (res.data) {
      setProfile(res.data);
      return res.data;
    }

    // If an Auth user exists (e.g. confirmed email) but has no profile row yet, safely create one.
    const meta = user.user_metadata as { username?: string; display_name?: string } | undefined;
    const ensured = await ensureProfileExists({
      id: user.id,
      username: meta?.username,
      displayName: meta?.display_name,
    });
    if (ensured.data) {
      setProfile(ensured.data);
      return ensured.data;
    }

    setProfile(null);
    return null;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (!mounted) return;
        if (error) {
          console.error('[AuthProvider] getSession error:', error);
        }
        const currentSession = data.session ?? null;
        setSession(currentSession);
        if (currentSession?.user) {
          await loadProfileForUser(currentSession.user);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession?.user) {
        await loadProfileForUser(nextSession.user);
      } else {
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfileForUser]);

  const refreshProfile = useCallback(async () => {
    return loadProfileForUser(session?.user ?? null);
  }, [loadProfileForUser, session?.user]);

  const signOut = useCallback(async (): Promise<{ error: string | null }> => {
    if (!isSupabaseConfigured) {
      setSession(null);
      setProfile(null);
      return { error: null };
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('[AuthProvider] signOut error:', error);
      return { error: error.message || 'Failed to log out.' };
    }
    setSession(null);
    setProfile(null);
    return { error: null };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      refreshProfile,
      signOut,
    }),
    [session, profile, loading, refreshProfile, signOut]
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
