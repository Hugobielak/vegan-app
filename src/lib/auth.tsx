import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase, supabaseConfigured } from './supabase';
import type { Profile } from './database.types';

type AuthState = {
  ready: boolean;
  /** Message si l'entrée sans compte a échoué (réseau, ou connexion anonyme non activée dans Supabase). */
  authError: string | null;
  retry: () => void;
  session: Session | null;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<Profile, 'first_name' | 'diet' | 'allergies' | 'budget_per_meal' | 'household_size' | 'newsletter_email' | 'newsletter_consent' | 'newsletter_consent_at'>>) => Promise<string | null>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!supabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Pas d'écran de connexion : sans session, on crée un compte invité (connexion anonyme Supabase).
  useEffect(() => {
    if (!supabaseConfigured) return;
    let alive = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      let current = data.session;
      if (!current) {
        const res = await supabase.auth.signInAnonymously();
        current = res.data.session;
        if (alive) setAuthError(res.error ? res.error.message : null);
      }
      if (!alive) return;
      setSession(current);
      setReady(true);
    })();
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, [attempt]);

  const retry = () => {
    setReady(false);
    setAuthError(null);
    setAttempt((a) => a + 1);
  };

  const userId = session?.user.id;
  const fetchProfile = useCallback(async () => {
    if (!userId) return null;
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    return data;
  }, [userId]);

  const refreshProfile = useCallback(async () => {
    setProfile(await fetchProfile());
  }, [fetchProfile]);

  useEffect(() => {
    let alive = true;
    fetchProfile().then((p) => alive && setProfile(p));
    return () => {
      alive = false;
    };
  }, [fetchProfile]);

  const updateProfile: AuthState['updateProfile'] = async (patch) => {
    if (!userId) return 'Non connecté';
    const { data, error } = await supabase.from('profiles').update(patch).eq('id', userId).select('*').single();
    if (error) return error.message;
    setProfile(data);
    return null;
  };

  return (
    <AuthContext.Provider value={{ ready, authError, retry, session, profile, refreshProfile, updateProfile }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
}
