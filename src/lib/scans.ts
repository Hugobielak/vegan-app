import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { readLocal, writeLocal } from './storage';
import { supabase } from './supabase';
import type { Scan, ScanVerdict } from './database.types';

export const FREE_SCANS_PER_DAY = 10;

export type Quota = { scansLeft: number | null; premium: boolean };

/** Scans restants aujourd'hui (null = illimité, premium). */
export async function getScanQuota(): Promise<Quota> {
  const { data, error } = await supabase.rpc('quota_status');
  const row = data?.[0];
  if (error || !row) return { scansLeft: FREE_SCANS_PER_DAY, premium: false };
  return { premium: row.premium, scansLeft: row.premium ? null : Math.max(0, FREE_SCANS_PER_DAY - row.scans_today) };
}

const SCANS_KEY = 'scans.v1';
const HISTORY = 60;

/** Historique : affiché tout de suite depuis le téléphone, puis rafraîchi à chaque retour sur l'écran. */
export function useScans() {
  const [scans, setScans] = useState<Scan[]>(() => readLocal<Scan[]>(SCANS_KEY, []));
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      supabase.from('scans').select('*').order('scanned_at', { ascending: false }).limit(HISTORY).then(({ data }) => {
        // Sans réseau, on garde ce qui est déjà affiché.
        if (!alive || !data) return;
        setScans(data);
        writeLocal(SCANS_KEY, data);
      });
      return () => {
        alive = false;
      };
    }, []),
  );
  return scans;
}

/** Un même produit scanné plusieurs fois n'apparaît qu'une fois, à sa date la plus récente. */
export function uniqueByProduct(scans: Scan[]) {
  const seen = new Set<string>();
  return scans.filter((s) => !seen.has(s.ean) && seen.add(s.ean));
}

/** Les 7 jours de la semaine en cours (lundi d'abord), avec les scans de chaque jour. */
export function weekOf(scans: Scan[], now = new Date()) {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  return ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((letter, i) => {
    const day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const ofDay = scans.filter((s) => new Date(s.scanned_at).toDateString() === day.toDateString());
    return { letter, scans: ofDay, today: day.toDateString() === now.toDateString() };
  });
}

/** Enregistre un scan. Renvoie « quota » si la limite gratuite du jour est atteinte. */
export async function recordScan(userId: string, ean: string, productName: string | null, verdict: ScanVerdict) {
  const { error } = await supabase.from('scans').insert({ user_id: userId, ean, product_name: productName, verdict });
  if (!error) return null;
  return error.message.includes('quota_scans_atteint') ? 'quota' : 'erreur';
}

export const VERDICT_LABEL: Record<ScanVerdict, string> = {
  vegan: '100 % vegan',
  vegetarien: 'Végétarien',
  non_vegan: 'Pas vegan',
  inconnu: 'À vérifier',
};
export const VERDICT_TONE = { vegan: 'matcha', vegetarien: 'butter', non_vegan: 'rose', inconnu: 'lav' } as const;
