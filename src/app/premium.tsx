import { useState } from 'react';
import { Redirect, router } from 'expo-router';
import { Parcours } from '@/components/accueil/Parcours';
import { usePremium } from '@/lib/premium';

/** Le paywall ouvert depuis l'app : l'essai et le prix, avec une croix pour revenir. */
export default function PremiumScreen() {
  const { premium } = usePremium();
  // Seul l'état à l'ouverture compte : un achat fait ici se termine normalement.
  const [already] = useState(premium);
  if (already) return <Redirect href="/profil" />;
  return <Parcours depart="paywall" onFin={() => (router.canGoBack() ? router.back() : router.replace('/'))} />;
}
