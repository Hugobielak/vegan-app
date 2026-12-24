import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { readLocal, writeLocal } from './storage';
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

const PROFILE_KEY = 'profil.v1';
const START_TIMEOUT_MS = 12_000;

/** Ouvre la session du téléphone ou, au premier lancement, crée le compte invité. */
async function openSession(): Promise<{ session: Session | null; error: string | null }> {
  const { data, error } = await supabase.auth.getSession();
  if (data.session) return { session: data.session, error: null };
  // Session existante mais impossible à rafraîchir (pas de réseau) : surtout ne pas créer un 2e compte, l'historique serait perdu.
  if (error) return { session: null, error: error.message };
  const res = await supabase.auth.signInAnonymously();
  return { session: res.data.session, error: res.error?.message ?? null };
}

function withTimeout<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('délai dépassé')), START_TIMEOUT_MS);
  });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!supabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(() => readLocal<Profile | null>(PROFILE_KEY, null));
  const [authError, setAuthError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Pas d'écran de connexion : sans session, on crée un compte invité (connexion anonyme Supabase).
  useEffect(() => {
    if (!supabaseConfigured) return;
    let alive = true;
    (async () => {
      const result = await withTimeout(openSession()).catch((e: unknown) => ({ session: null, error: String(e) }));
      if (!alive) return;
      setAuthError(result.error);
      // Ne jamais écraser une session arrivée entre-temps par onAuthStateChange.
      if (result.session) setSession(result.session);
      setReady(true);
    })();
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, [attempt]);

  // Lancée sans réseau, l'app retente seule quand on y revient.
  const missing = ready && !session;
  useEffect(() => {
    if (!missing || !supabaseConfigured) return;
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setAttempt((a) => a + 1));
    return () => sub.remove();
  }, [missing]);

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
    const p = await fetchProfile();
    if (p) setProfile(p);
  }, [fetchProfile]);

  useEffect(() => {
    let alive = true;
    fetchProfile().then((p) => alive && p && setProfile(p));
    return () => {
      alive = false;
    };
  }, [fetchProfile]);

  useEffect(() => {
    if (profile) writeLocal(PROFILE_KEY, profile);
  }, [profile]);

  const updateProfile: AuthState['updateProfile'] = async (patch) => {
    if (!userId) return 'Non connecté';
    // Affichage immédiat ; en cas d'échec, on remet les anciennes valeurs des champs modifiés.
    const before = profile;
    setProfile((p) => (p ? { ...p, ...patch } : p));
    const { data, error } = await supabase.from('profiles').update(patch).eq('id', userId).select('*').single();
    if (!error) {
      if (!before) setProfile(data);
      return null;
    }
    if (before) {
      const undo = Object.fromEntries(Object.keys(patch).map((k) => [k, before[k as keyof Profile]])) as Partial<Profile>;
      setProfile((p) => (p ? { ...p, ...undo } : p));
    }
    return error.message;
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
