import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { createStore } from './store';
import { supabase, supabaseConfigured } from './supabase';
import type { Profile } from './database.types';

type ProfilePatch = Partial<Pick<Profile, 'first_name' | 'diet' | 'allergies' | 'budget_per_meal' | 'household_size' | 'newsletter_email' | 'newsletter_consent' | 'newsletter_consent_at'>>;

type AuthState = {
  /** Nul tant que le compte invité n'a pas pu être créé. L'app marche quand même, avec les données du téléphone. */
  session: Session | null;
  profile: Profile;
  updateProfile: (patch: ProfilePatch) => void;
};

const now = new Date(0).toISOString();
const NEW_PROFILE: Profile = {
  id: 'local', first_name: null, diet: 'vegan', allergies: [], budget_per_meal: null, household_size: 1, premium: false,
  newsletter_email: null, newsletter_consent: false, newsletter_consent_at: null, created_at: now, updated_at: now,
};

/** `unsent` : réglages modifiés sur le téléphone et pas encore enregistrés sur le serveur. */
const store = createStore<{ profile: Profile; unsent: ProfilePatch }>('profil.v2', { profile: NEW_PROFILE, unsent: {} });

/** Ouvre la session du téléphone ou, au premier lancement, crée le compte invité. */
async function openSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (data.session) return data.session;
  // Session existante mais impossible à rafraîchir (pas de réseau) : surtout ne pas créer un 2e compte.
  if (error) return null;
  return (await supabase.auth.signInAnonymously()).data.session;
}

async function syncProfile(userId: string) {
  const sent = store.get().unsent;
  const table = supabase.from('profiles');
  const { data } = Object.keys(sent).length
    ? await table.update(sent).eq('id', userId).select('*').maybeSingle()
    : await table.select('*').eq('id', userId).maybeSingle();
  if (!data) return;
  // Garde ce qui a changé pendant l'envoi.
  const unsent = Object.fromEntries(Object.entries(store.get().unsent).filter(([k, v]) => sent[k as keyof ProfilePatch] !== v)) as ProfilePatch;
  store.set({ profile: { ...data, ...unsent }, unsent });
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [attempt, setAttempt] = useState(0);
  const { profile } = store.useValue();
  const userId = session?.user.id;

  // Pas d'écran de connexion, et l'app n'attend jamais le réseau pour s'ouvrir.
  useEffect(() => {
    if (!supabaseConfigured) return;
    let alive = true;
    openSession().then((s) => alive && s && setSession(s)).catch(() => {});
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, [attempt]);

  // Au retour dans l'app : on retente le compte invité s'il manque, sinon on envoie ce qui attend.
  useEffect(() => {
    if (!supabaseConfigured) return;
    if (userId) syncProfile(userId).catch(() => {});
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      if (userId) syncProfile(userId).catch(() => {});
      else setAttempt((a) => a + 1);
    });
    return () => sub.remove();
  }, [userId]);

  const updateProfile = (patch: ProfilePatch) => {
    const s = store.get();
    store.set({ profile: { ...s.profile, ...patch }, unsent: { ...s.unsent, ...patch } });
    if (userId) syncProfile(userId).catch(() => {});
  };

  return <AuthContext.Provider value={{ session, profile, updateProfile }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
}
