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

export async function recentScans(limit = 10): Promise<Scan[]> {
  const { data } = await supabase.from('scans').select('*').order('scanned_at', { ascending: false }).limit(limit);
  return data ?? [];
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
