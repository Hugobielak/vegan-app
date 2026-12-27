import 'expo-sqlite/localStorage/install';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import type { Database } from './database.types';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

/**
 * Coupé exprès : la politique de confidentialité promet qu'aucun compte ni aucune donnée ne part chez Supabase.
 * À rouvrir avec la sauvegarde en ligne (connexion Apple), APRÈS avoir mis à jour la politique et les déclarations des stores.
 */
const ONLINE_BACKUP: boolean = false;

/** Vrai si l'app a le droit de parler à Supabase, et sait où le joindre (voir docs/supabase.md). */
export const supabaseConfigured = ONLINE_BACKUP && url.length > 0 && key.length > 0;

export const supabase = createClient<Database>(url || 'http://localhost:54321', key || 'non-configure', {
  auth: {
    storage: localStorage,
    autoRefreshToken: supabaseConfigured,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Rafraîchit la session seulement quand l'app est au premier plan.
if (supabaseConfigured && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
