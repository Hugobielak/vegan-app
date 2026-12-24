import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { dayKey, markActive } from './habits';
import { createStore } from './store';
import { supabase } from './supabase';
import type { Scan, ScanVerdict } from './database.types';

export const FREE_SCANS_PER_DAY = 10;
const HISTORY = 200;

export type Quota = { scansLeft: number | null; premium: boolean };

/**
 * L'historique vit sur le téléphone et marche sans compte ni réseau.
 * Les lignes « local- » attendent d'être envoyées à Supabase ; « garde- » : refusées par le serveur, gardées ici.
 */
const store = createStore<Scan[]>('scans.v1', []);
const PENDING = 'local-';
const KEPT = 'garde-';

const onDay = (s: Scan, day: string) => dayKey(new Date(s.scanned_at)) === day;
const newestFirst = (a: Scan, b: Scan) => b.scanned_at.localeCompare(a.scanned_at);

let syncing = false;
async function sync() {
  if (syncing) return;
  syncing = true;
  try {
    const { data: auth } = await supabase.auth.getSession();
    const userId = auth.session?.user.id;
    if (!userId) return;
    for (const s of store.get().filter((x) => x.id.startsWith(PENDING))) {
      const { data, error } = await supabase
        .from('scans')
        .insert({ user_id: userId, ean: s.ean, product_name: s.product_name, verdict: s.verdict, scanned_at: s.scanned_at })
        .select('*')
        .single();
      if (error && !error.message.includes('quota_scans_atteint')) return; // réseau : on réessaiera
      const saved = data ?? { ...s, id: s.id.replace(PENDING, KEPT) };
      store.set(store.get().map((x) => (x.id === s.id ? saved : x)));
    }
    const { data } = await supabase.from('scans').select('*').order('scanned_at', { ascending: false }).limit(HISTORY);
    if (!data) return;
    const onlyHere = store.get().filter((s) => s.id.startsWith(PENDING) || s.id.startsWith(KEPT));
    store.set([...onlyHere, ...data].sort(newestFirst).slice(0, HISTORY));
  } catch {
    // Hors ligne : l'historique du téléphone reste affiché.
  } finally {
    syncing = false;
  }
}

export const useScans = store.useValue;

/** À poser sur les écrans qui montrent l'historique : le met à jour à chaque retour. */
export function useScanSync() {
  useFocusEffect(useCallback(() => void sync(), []));
}

/** Scans restants aujourd'hui (null = illimité, premium). */
export function quotaOf(scans: Scan[], premium: boolean): Quota {
  const used = scans.filter((s) => onDay(s, dayKey())).length;
  return { premium, scansLeft: premium ? null : Math.max(0, FREE_SCANS_PER_DAY - used) };
}

/** Enregistre un scan. Revoir le même produit dans la journée ne consomme pas un 2e scan. */
export function recordScan(ean: string, productName: string | null, verdict: ScanVerdict) {
  const scans = store.get();
  if (!scans.some((s) => s.ean === ean && onDay(s, dayKey()))) {
    const now = new Date();
    store.set([{ id: `${PENDING}${now.getTime()}`, user_id: '', ean, product_name: productName, verdict, scanned_at: now.toISOString() }, ...scans].slice(0, HISTORY));
  }
  markActive();
  void sync();
}

/** Un même produit scanné plusieurs fois n'apparaît qu'une fois, à sa date la plus récente. */
export function uniqueByProduct(scans: Scan[]) {
  const seen = new Set<string>();
  return scans.filter((s) => !seen.has(s.ean) && seen.add(s.ean));
}

export const VERDICT_LABEL: Record<ScanVerdict, string> = {
  vegan: '100 % vegan',
  vegetarien: 'Végétarien',
  non_vegan: 'Pas vegan',
  inconnu: 'À vérifier',
};
export const VERDICT_TONE = { vegan: 'matcha', vegetarien: 'butter', non_vegan: 'rose', inconnu: 'lav' } as const;
